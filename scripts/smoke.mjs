// Prueba en navegador: la página carga sin errores y el botón Guardar del panel guarda. Uso: npm run smoke
// Necesita Playwright (npm i --no-save playwright && npx playwright install chromium).
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import assert from "node:assert/strict";

let chromium;
try { ({ chromium } = await import("playwright")); } catch { console.log("Playwright no está instalado; se omite la prueba de navegador."); process.exit(0); }

const tipos = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2", ".ico": "image/x-icon", ".xml": "application/xml" };
const server = http.createServer(async (rq, rs) => {
  let p = normalize(decodeURIComponent(new URL(rq.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(join("public", p)); rs.writeHead(200, { "content-type": tipos[extname(p)] || "application/octet-stream" }); rs.end(b); }
  catch { rs.writeHead(404); rs.end("no"); }
}).listen(0);
const base = "http://localhost:" + server.address().port;
const browser = await chromium.launch();
let fallos = 0;
const prueba = async (nombre, fn) => { try { await fn(); console.log("  ok  " + nombre); } catch (e) { fallos++; console.error("FALLA " + nombre + "\n" + e.message); } };

for (const [nombre, ancho] of [["escritorio", 1366], ["móvil", 390]]) {
  await prueba("inicio en " + nombre + " sin errores ni desbordes", async () => {
    const pg = await browser.newPage({ viewport: { width: ancho, height: 800 } });
    const errores = [];
    pg.on("pageerror", (e) => errores.push(e.message));
    pg.on("response", (r) => { const u = new URL(r.url()); if (r.status() >= 400 && !u.pathname.startsWith("/api/") && u.pathname !== "/novedades.xml") errores.push(r.status() + " " + u.pathname); });
    await pg.route("**/api/**", (r) => r.fulfill({ status: 404, body: "{}" }));
    await pg.goto(base + "/"); await pg.waitForTimeout(1500);
    assert.deepEqual(errores, []);
    assert.equal(await pg.evaluate("document.documentElement.scrollWidth - innerWidth"), 0);
    await pg.close();
  });
}

await prueba("panel: el botón Guardar de una novedad guarda", async () => {
  const guardados = [];
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  await ctx.addInitScript("sessionStorage.setItem('cp-admin','x')");
  const pg = await ctx.newPage();
  const errores = [];
  pg.on("pageerror", (e) => errores.push(e.message));
  await pg.route("**/api/admin/**", (r) => {
    const rq = r.request(), u = rq.url();
    if (rq.method() === "POST") { const j = JSON.parse(rq.postData()); if (j.op === "save") guardados.push(j); return r.fulfill({ json: { ok: true, id: 1 } }); }
    if (u.includes("t=resumen")) return r.fulfill({ json: { ok: true, tablas: {}, almacen: "d1", buzon: { pendientes: 0, publicados: 0 }, archivos: { total: 0, bytes: 0 }, ajustes: {} } });
    if (u.includes("guestbook")) return r.fulfill({ json: { ok: true, items: [] } });
    return r.fulfill({ json: { ok: true, items: [], values: {} } });
  });
  await pg.goto(base + "/admin.html#novedades"); await pg.waitForSelector(".tab");
  await pg.getByRole("button", { name: "Nueva novedad" }).first().click();
  await pg.waitForSelector("dialog input[type=text]");
  await pg.fill("dialog input[type=text]", "Prueba");
  await pg.click("dialog .dlg-f .filled");
  await pg.waitForTimeout(500);
  assert.equal(guardados.length, 1, "no se envió el guardado");
  assert.equal(guardados[0].t, "novedades");
  assert.deepEqual(errores, []);
  await ctx.close();
});

await prueba("juego: la tecla G abre Gato Runner, se salta y Esc cierra", async () => {
  const pg = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  const errores = [];
  pg.on("pageerror", (e) => errores.push(e.message));
  await pg.addInitScript("localStorage.setItem('cp-onboard','1')");
  await pg.route("**/api/**", (r) => r.fulfill({ status: 404, body: "{}" }));
  await pg.goto(base + "/"); await pg.waitForTimeout(1200);
  await pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close())");
  await pg.keyboard.press("g"); await pg.waitForTimeout(500);
  assert.equal(await pg.evaluate("!!document.querySelector('#game[open]')"), true);
  await pg.keyboard.press("Space"); await pg.waitForTimeout(400);
  const pix = await pg.evaluate("(() => { const c = document.querySelector('#game canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4 * 97) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size; })()");
  assert.ok(pix > 5, "el lienzo tiene dibujo");
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(600);
  assert.equal(await pg.evaluate("!document.querySelector('#game[open]')"), true);
  assert.deepEqual(errores, []);
  await pg.close();
});

await prueba("panel: el menú lateral se desliza solo cuando no cabe", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 480 } });
  await ctx.addInitScript("sessionStorage.setItem('cp-admin','x')");
  const pg = await ctx.newPage();
  await pg.route("**/api/admin/**", (r) => r.fulfill({ json: { ok: true, items: [], values: {}, tablas: {}, almacen: "d1", buzon: { pendientes: 0, publicados: 0 }, archivos: { total: 0, bytes: 0 } } }));
  await pg.goto(base + "/admin.html"); await pg.waitForSelector(".tab");
  await pg.mouse.move(100, 300); await pg.mouse.wheel(0, 300); await pg.waitForTimeout(300);
  const r = await pg.evaluate("[document.querySelector('.side').scrollTop, scrollY]");
  assert.ok(r[0] > 100 && r[1] === 0, "se mueve el menú, no la página: " + r);
  await ctx.close();
});

await browser.close(); server.close();
if (fallos) process.exit(1);
console.log("Prueba de navegador en orden.");
