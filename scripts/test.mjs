// Pruebas de las funciones (panel, respaldo, límites, RSS, sitemap) sobre una D1 simulada. Uso: npm test
import { crearEntorno } from "./lib/d1-simulada.mjs";
import assert from "node:assert/strict";

process.removeAllListeners("warning");
const { db, env } = crearEntorno();
const data = await import("../functions/api/admin/data.js");
const pet = await import("../functions/api/pet.js");
const buzon = await import("../functions/api/guestbook.js");
const rss = await import("../functions/novedades.xml.js");
const mapa = await import("../functions/sitemap-contenido.xml.js");
const contenido = await import("../functions/api/contenido.js");

const req = (url, o = {}, ip = "1.1.1.1") => new Request("http://sitio" + url, { ...o, headers: { "cf-connecting-ip": ip, "content-type": "application/json", ...(o.headers || {}) } });
const admin = (token) => ({ authorization: "Bearer " + token });
const post = (body, token = env.ADMIN_TOKEN) => data.onRequestPost({ env, request: req("/api/admin/data", { method: "POST", headers: admin(token), body: JSON.stringify(body) }) }).then((r) => r.json());

let ok = 0;
const prueba = async (nombre, fn) => { try { await fn(); ok++; console.log("  ok  " + nombre); } catch (e) { console.error("FALLA " + nombre + "\n" + e.message + "\n" + (e.stack||"").split("\n").filter((l)=>l.includes("test.mjs")).join("\n")); process.exitCode = 1; } };

await prueba("guardar una novedad y verla en el contenido público", async () => {
  const r = await post({ t: "novedades", op: "save", row: { titulo: "Hola mundo", fecha: "2026-01-02", descripcion: "texto", publicado: 1 } });
  assert.equal(r.ok, true);
  const js = await (await contenido.onRequestGet({ env, request: req("/api/contenido") })).text();
  assert.match(js, /Hola mundo/);
});

await prueba("rechaza datos inválidos", async () => {
  const r = await post({ t: "fechas", op: "save", row: { nombre: "x", mes: "13", dia: "40", tipo: "zzz" } });
  assert.equal(r.ok, false);
});

await prueba("las fechas del panel llegan al sitio", async () => {
  await post({ t: "fechas", op: "save", row: { nombre: "Cumple", mes: "3", dia: "14", tipo: "personal", icono: "cake", publicado: 1 } });
  const js = await (await contenido.onRequestGet({ env, request: req("/api/contenido") })).text();
  assert.match(js, /"fechas":\[\{"m":3,"d":14/);
});

await prueba("RSS y sitemap incluyen lo publicado", async () => {
  const x = await (await rss.onRequestGet({ env, request: req("/novedades.xml") })).text();
  assert.match(x, /Hola mundo/);
  const m = await (await mapa.onRequestGet({ env, request: req("/sitemap.xml") })).text();
  assert.match(m, /<lastmod>2026-01-02<\/lastmod>/);
});

await prueba("respaldo: exportar, vaciar y restaurar devuelve lo mismo", async () => {
  await post({ t: "ajustes", op: "settings", values: { rol: "Rol de prueba" } });
  const bk = await (await data.onRequestGet({ env, request: req("/api/admin/data?t=export", { headers: admin(env.ADMIN_TOKEN) }) })).json();
  assert.equal(bk.formato, "zorens-place-respaldo");
  for (const t of ["novedades", "fechas", "ajustes"]) db.exec("DELETE FROM " + t);
  assert.equal((await post({ t: "respaldo", op: "restore", backup: bk })).ok, false, "sin confirmar no restaura");
  const r = await post({ t: "respaldo", op: "restore", backup: bk, confirmar: true });
  assert.equal(r.ok, true);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM novedades").get().n, 1);
  assert.equal(db.prepare("SELECT valor FROM ajustes WHERE clave='rol'").get().valor, "Rol de prueba");
  assert.equal((await post({ t: "respaldo", op: "restore", backup: { formato: "otro" }, confirmar: true })).ok, false);
});

await prueba("el panel se bloquea tras 8 contraseñas incorrectas", async () => {
  const codigos = [];
  for (let i = 0; i < 10; i++) codigos.push((await data.onRequestGet({ env, request: req("/api/admin/data?t=resumen", { headers: admin("mala") }, "9.9.9.9") })).status);
  assert.deepEqual(codigos.slice(0, 8), Array(8).fill(401));
  assert.equal(codigos[9], 429);
});

await prueba("las caricias tienen límite de frecuencia", async () => {
  db.exec("CREATE TABLE IF NOT EXISTS counters (key TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0)");
  const c = [];
  for (let i = 0; i < 42; i++) c.push((await pet.onRequestPost({ env, request: req("/api/pet", { method: "POST", body: '{"n":1}' }, "8.8.8.8") })).status);
  assert.equal(c[0], 200);
  assert.equal(c[41], 429);
});

await prueba("buzón: acepta un mensaje, pide esperar al siguiente y se llena si hay demasiados sin revisar", async () => {
  const enviar = (ip) => buzon.onRequestPost({ env, request: req("/api/guestbook", { method: "POST", body: JSON.stringify({ name: "Ana", message: "Hola" }) }, ip) });
  assert.equal((await enviar("7.7.7.7")).status, 201);
  assert.equal((await enviar("7.7.7.7")).status, 429);
  for (let i = 0; i < 300; i++) db.prepare("INSERT INTO guestbook (name, message, created_at, approved, ip_hash) VALUES ('x','y',1,0,?)").run("h" + i);
  assert.equal((await enviar("6.6.6.6")).status, 503);
});

await prueba("publicación programada: no se ve antes de su fecha y sí después", async () => {
  const futura = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  await post({ t: "novedades", op: "save", row: { titulo: "Futura", fecha: "2026-02-02", publicar_en: futura, publicado: 1 } });
  await post({ t: "novedades", op: "save", row: { titulo: "Pasada", fecha: "2026-02-03", publicar_en: "2020-01-01", publicado: 1 } });
  const leer = async () => (await (await contenido.onRequestGet({ env, request: req("/api/contenido") })).text());
  let js = await leer();
  assert.ok(!js.includes("Futura") && js.includes("Pasada"));
  assert.ok(!(await (await rss.onRequestGet({ env, request: req("/novedades.xml") })).text()).includes("Futura"));
  await post({ t: "ajustes", op: "settings", values: { zona_horas: "14" } });   // huso adelantado: hoy ya es otro día
  const fila = db.prepare("SELECT id FROM novedades WHERE titulo = 'Futura'").get();
  db.prepare("UPDATE novedades SET publicar_en = ? WHERE id = ?").run(new Date(Date.now() + 14 * 3600000).toISOString().slice(0, 10), fila.id);
  js = await leer();
  assert.ok(js.includes("Futura"), "con el huso del ajuste ya debería verse");
  await post({ t: "ajustes", op: "settings", values: { zona_horas: "" } });
  const r = await post({ t: "novedades", op: "save", row: { id: fila.id, publicar_en: "" } });
  assert.equal(r.ok, true);
  assert.equal(db.prepare("SELECT publicar_en FROM novedades WHERE id = ?").get(fila.id).publicar_en, "", "vaciar la fecha la quita");
});

await prueba("papelera: lo borrado se puede restaurar con su mismo id", async () => {
  const fila = db.prepare("SELECT id FROM novedades WHERE titulo = 'Pasada'").get();
  const d = await post({ t: "novedades", op: "delete", id: fila.id });
  assert.equal(d.ok, true);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM novedades WHERE id = ?").get(fila.id).n, 0);
  const lista = await (await data.onRequestGet({ env, request: req("/api/admin/data?t=papelera", { headers: admin(env.ADMIN_TOKEN) }) })).json();
  assert.equal(lista.items.length, 1);
  assert.equal(lista.items[0].fila.titulo, "Pasada");
  assert.equal((await post({ t: "papelera", op: "restore", id: lista.items[0].id })).ok, true);
  assert.equal(db.prepare("SELECT titulo FROM novedades WHERE id = ?").get(fila.id).titulo, "Pasada");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM papelera").get().n, 0);
});

await prueba("una base anterior a la v4.10 se actualiza sola", async () => {
  const vieja = crearEntorno({ antigua: true });
  assert.throws(() => vieja.db.prepare("SELECT publicar_en FROM novedades").all());
  const dv = data;
  const r = await dv.onRequestGet({ env: vieja.env, request: req("/api/admin/data?t=novedades", { headers: admin(vieja.env.ADMIN_TOKEN) }, "5.5.5.5") });
  assert.equal(r.status, 200);
  assert.doesNotThrow(() => vieja.db.prepare("SELECT publicar_en FROM novedades").all());
});


const visita = await import("../functions/api/visita.js");
const get = async (url, e = env) => (await data.onRequestGet({ env: e, request: req(url, { headers: admin(e.ADMIN_TOKEN) }), waitUntil: (p) => p })).json();

await prueba("estadísticas: cuenta visitas, un visitante único por día y respeta No rastrear", async () => {
  const v = (r, ip, h = {}) => visita.onRequestPost({ env, request: req("/api/visita", { method: "POST", headers: h, body: JSON.stringify({ r }) }, ip) });
  await v("/", "9.9.9.1"); await v("/", "9.9.9.1"); await v("/links.html", "9.9.9.2"); await v("/loquesea?x=1", "9.9.9.3");
  assert.equal((await v("/", "9.9.9.4", { dnt: "1" })).status, 204);
  const e = await get("/api/admin/data?t=estadisticas");
  assert.equal(e.ok, true);
  const hoyD = e.dias[13];
  assert.equal(hoyD.v, 4); assert.equal(hoyD.u, 3);
  assert.deepEqual(e.top.map((x) => x.ruta).sort(), ["/", "/links", "/otra"]);
});

await prueba("copias en R2: automática cada 7 días, listar y restaurar", async () => {
  const mem = new Map();
  const R2 = {
    async put(k, v) { mem.set(k, { v, t: Date.now() }); },
    async get(k) { const o = mem.get(k); return o && { body: o.v, json: async () => JSON.parse(o.v) }; },
    async list() { return { objects: [...mem].map(([key, o]) => ({ key, size: o.v.length, uploaded: o.t })) }; },
    async delete(k) { (Array.isArray(k) ? k : [k]).forEach((x) => mem.delete(x)); }
  };
  const e = { ...env, MEDIA: R2 };
  await get("/api/admin/data?t=resumen", e);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(mem.size, 1);
  await get("/api/admin/data?t=resumen", e);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(mem.size, 1, "no crea otra dentro de la semana");
  const lista = await get("/api/admin/data?t=respaldos", e);
  assert.equal(lista.items.length, 1);
  assert.match(lista.items[0].clave, /^respaldos\/auto-/);
  db.prepare("DELETE FROM novedades").run();
  const pst = (b) => data.onRequestPost({ env: e, request: req("/api/admin/data", { method: "POST", headers: admin(e.ADMIN_TOKEN), body: JSON.stringify(b) }) }).then((r) => r.json());
  assert.equal((await pst({ t: "respaldos", op: "restaurar", clave: "../x" })).ok, false);
  assert.equal((await pst({ t: "respaldos", op: "restaurar", clave: lista.items[0].clave, confirmar: true })).ok, true);
  assert.ok(db.prepare("SELECT COUNT(*) n FROM novedades").get().n >= 1);
  assert.equal(mem.size, 2, "antes de restaurar guarda la copia actual");
});


const pNov = await import("../functions/novedad/[id].js");
const pPro = await import("../functions/proyecto/[id].js");
const grafoMod = await import("../functions/_lib/estructurados.js");

await prueba("páginas propias: novedad y proyecto, con vista previa, y las ocultas dan 404", async () => {
  const a = (await post({ t: "novedades", op: "save", row: { titulo: "Primera <b>", fecha: "2026-03-01", descripcion: "Uno\n\nDos", publicado: 1 } })).id;
  const b = (await post({ t: "novedades", op: "save", row: { titulo: "Segunda", fecha: "2026-04-01", descripcion: "x", publicado: 1 } })).id;
  const oculta = (await post({ t: "novedades", op: "save", row: { titulo: "Futura", fecha: "2026-05-01", descripcion: "x", publicado: 1, publicar_en: "2999-01-01" } })).id;
  const id = db.prepare("SELECT id FROM novedades WHERE titulo = 'Primera <b>'").get().id;
  const r = await pNov.onRequestGet({ env, request: req("/novedad/" + id), params: { id: String(id) } });
  assert.equal(r.status, 200);
  const h = await r.text();
  assert.match(h, /og:image" content="http:\/\/sitio\/assets\/og\.png/);
  assert.match(h, /Primera &lt;b&gt;/); assert.doesNotMatch(h, /Primera <b>/);
  assert.match(h, /BlogPosting/); assert.match(h, /<p>Uno<\/p><p>Dos<\/p>/);
  assert.match(h, /href="\/novedad\/\d+"/, "enlace a la siguiente");
  const fu = db.prepare("SELECT id FROM novedades WHERE titulo = 'Futura' AND publicar_en = '2999-01-01'").get().id;
  assert.equal((await pNov.onRequestGet({ env, request: req("/novedad/" + fu), params: { id: String(fu) } })).status, 404);
  assert.equal((await pNov.onRequestGet({ env, request: req("/novedad/abc"), params: { id: "abc" } })).status, 404);
  await post({ t: "proyectos", op: "save", row: { titulo: "Mi proyecto", slug: "mi-proyecto", descripcion: "corto", descripcion_larga: "largo", etiquetas: "a, b", progreso: 40, enlaces: "Código | https://github.com/x | code\nMalo | javascript:alert(1)", publicado: 1 } });
  const p = await pPro.onRequestGet({ env, request: req("/proyecto/mi-proyecto"), params: { id: "mi-proyecto" } });
  const ph = await p.text();
  assert.equal(p.status, 200); assert.match(ph, /40% completado/); assert.match(ph, /https:\/\/github\.com\/x/); assert.doesNotMatch(ph, /javascript:/);
  const pid = db.prepare("SELECT id FROM proyectos WHERE slug = 'mi-proyecto'").get().id;
  assert.equal((await pPro.onRequestGet({ env, request: req("/proyecto/" + pid), params: { id: String(pid) } })).status, 200);
  assert.equal((await pPro.onRequestGet({ env, request: req("/proyecto/nada"), params: { id: "nada" } })).status, 404);
  const mapaTxt = await (await mapa.onRequestGet({ env, request: req("/sitemap.xml") })).text();
  assert.match(mapaTxt, new RegExp("/novedad/" + id)); assert.match(mapaTxt, /\/proyecto\/mi-proyecto/); assert.doesNotMatch(mapaTxt, new RegExp("/novedad/" + fu + "<"));
  assert.match(await (await rss.onRequestGet({ env, request: req("/novedades.xml") })).text(), /<link>http:\/\/sitio\/novedad\/\d+<\/link>/);
  await post({ t: "libros", op: "save", row: { titulo: "Mi libro", anio: 2025, paginas: 120, publicado: 1 } });
  const g = await grafoMod.grafo(env, "http://sitio");
  assert.ok(g["@graph"].some((x) => x["@type"] === "Book" && x.numberOfPages === 120));
  assert.ok(g["@graph"].some((x) => x["@type"] === "CreativeWork" && /proyecto\/mi-proyecto/.test(x.url)));
});


const pAhora = await import("../functions/ahora.js");
const pBuscar = await import("../functions/buscar.js");

await prueba("ahora mismo y buscador: salen del panel, escapan HTML y respetan lo oculto", async () => {
  const vacia = await (await pAhora.onRequestGet({ env, request: req("/ahora") })).text();
  assert.match(vacia, /noindex/);
  assert.equal((await post({ t: "ajustes", op: "settings", values: { ahora_items: "Leyendo | Un <libro>\nsolo texto", ahora_fecha: "2026-12-01" } })).ok, true);
  const h = await (await pAhora.onRequestGet({ env, request: req("/ahora") })).text();
  assert.match(h, /<b>Leyendo<\/b><span>Un &lt;libro&gt;<\/span>/); assert.match(h, /1 de diciembre de 2026/); assert.doesNotMatch(h, /noindex/);
  const bus = async (q, ip = "7.7.7.7") => (await pBuscar.onRequestGet({ env, request: req("/buscar?q=" + encodeURIComponent(q), {}, ip) })).text();
  assert.match(await bus("Mi proyecto"), /\/proyecto\/mi-proyecto/);
  assert.match(await bus("Segunda"), /\/novedad\/\d+/);
  await post({ t: "novedades", op: "save", row: { titulo: "Zzoculta", fecha: "2026-06-01", descripcion: "x", publicado: 1, publicar_en: "2999-01-01" } });
  assert.match(await bus("Zzoculta"), /No encontré/, "lo programado no aparece");
  assert.match(await bus("<script>"), /No encontré nada con «&lt;script&gt;»/);
  assert.match(await bus("100%"), /No encontré/);
  for (let i = 0; i < 30; i++) await bus("zzz", "8.8.8.8");
  assert.match(await bus("zzz", "8.8.8.8"), /Demasiadas búsquedas/);
});

console.log(process.exitCode ? "Hay pruebas con fallos." : `Todo en orden (${ok} pruebas).`);
