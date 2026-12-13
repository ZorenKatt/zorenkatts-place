// Pruebas de las funciones (panel, respaldo, límites, RSS, sitemap) sobre una D1 simulada. Uso: npm test
import { crearEntorno } from "./lib/d1-simulada.mjs";
import assert from "node:assert/strict";

process.removeAllListeners("warning");
const { db, env } = crearEntorno();
const data = await import("../functions/api/admin/data.js");
const pet = await import("../functions/api/pet.js");
const buzon = await import("../functions/api/guestbook.js");
const rss = await import("../functions/novedades.xml.js");
const mapa = await import("../functions/sitemap.xml.js");
const contenido = await import("../functions/api/contenido.js");

const req = (url, o = {}, ip = "1.1.1.1") => new Request("http://sitio" + url, { ...o, headers: { "cf-connecting-ip": ip, "content-type": "application/json", ...(o.headers || {}) } });
const admin = (token) => ({ authorization: "Bearer " + token });
const post = (body, token = env.ADMIN_TOKEN) => data.onRequestPost({ env, request: req("/api/admin/data", { method: "POST", headers: admin(token), body: JSON.stringify(body) }) }).then((r) => r.json());

let ok = 0;
const prueba = async (nombre, fn) => { try { await fn(); ok++; console.log("  ok  " + nombre); } catch (e) { console.error("FALLA " + nombre + "\n" + e.message); process.exitCode = 1; } };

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

console.log(process.exitCode ? "Hay pruebas con fallos." : `Todo en orden (${ok} pruebas).`);
