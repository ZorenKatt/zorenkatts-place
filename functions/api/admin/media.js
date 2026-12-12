// Archivos del panel /admin (imágenes de la galería, portadas y PDF de los libros).
//   GET    /api/admin/media                 → lista
//   POST   /api/admin/media?name=x.png      → cuerpo = el archivo (si hay un bucket R2 llamado MEDIA)
//   POST   /api/admin/media  {name, data}   → data = base64 (sin R2: se guarda en D1, solo imágenes hasta ~900 KB)
//   DELETE /api/admin/media?id=3
// Se sirven desde /media/<id>/<nombre> (ver functions/media/[[path]].js).
import { json, clean } from "../../_lib/util.js";
import { guard, ensureSchema, purge } from "../../_lib/admin.js";

const MAX_D1 = 900 * 1024, MAX_R2 = 40 * 1024 * 1024;

function sniff(b) {                         // tipo real según los primeros bytes
  const s = (i, str) => [...str].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0x89 && s(1, "PNG")) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (s(0, "GIF8")) return "image/gif";
  if (s(0, "RIFF") && s(8, "WEBP")) return "image/webp";
  if (s(4, "ftypavif")) return "image/avif";
  if (s(0, "%PDF")) return "application/pdf";
  return null;
}
const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp", "image/avif": "avif", "application/pdf": "pdf" };
function safeName(n, tipo) {
  const base = clean(n, 80).replace(/\.[a-z0-9]+$/i, "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "archivo";
  return base + "." + EXT[tipo];
}

export async function onRequestGet({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  await ensureSchema(env);
  const { results } = await env.DB.prepare("SELECT id, nombre, tipo, tam, creado, almacen FROM archivos ORDER BY id DESC LIMIT 300").all();
  return json({ ok: true, items: results.map((r) => ({ ...r, url: "/media/" + r.id + "/" + r.nombre })), almacen: env.MEDIA ? "r2" : "d1" });
}

export async function onRequestPost({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  await ensureSchema(env);
  const url = new URL(request.url);
  let name, tipo, size, key = null, datos = null;

  if (env.MEDIA && request.headers.get("Content-Type") !== "application/json") {
    size = Number(request.headers.get("Content-Length") || 0);
    if (!size || size > MAX_R2) return json({ ok: false, error: "too-big", max: MAX_R2 }, 413);
    const [a, b] = request.body.tee();                        // a: primeros bytes para validar · b: se guarda
    const head = new Uint8Array(await (async () => { const r = a.getReader(); let buf = new Uint8Array(0); while (buf.length < 16) { const { value, done } = await r.read(); if (done) break; const n = new Uint8Array(buf.length + value.length); n.set(buf); n.set(value, buf.length); buf = n; } r.cancel(); return buf; })());
    tipo = sniff(head);
    if (!tipo) { b.cancel(); return json({ ok: false, error: "bad-type" }, 415); }
    name = safeName(url.searchParams.get("name"), tipo);
    key = "u/" + Date.now().toString(36) + "-" + name;
    await env.MEDIA.put(key, b, { httpMetadata: { contentType: tipo } });
  } else {
    let body;
    try { body = await request.json(); } catch (e) { return json({ ok: false, error: "bad-json" }, 400); }
    const data = String(body.data || "");
    size = Math.floor(data.length * 3 / 4);
    if (!data || size > MAX_D1) return json({ ok: false, error: "too-big", max: MAX_D1, hint: "Conecta un bucket R2 llamado MEDIA para archivos grandes" }, 413);
    let head;
    try { head = Uint8Array.from(atob(data.slice(0, 24)), (c) => c.charCodeAt(0)); } catch (e) { return json({ ok: false, error: "bad-base64" }, 400); }
    tipo = sniff(head);
    if (!tipo || tipo === "application/pdf") return json({ ok: false, error: tipo ? "pdf-needs-r2" : "bad-type" }, 415);
    name = safeName(body.name, tipo);
    datos = data;
  }
  const res = await env.DB.prepare("INSERT INTO archivos (nombre, tipo, tam, creado, almacen, clave, datos) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(name, tipo, size, Date.now(), key ? "r2" : "d1", key, datos).run();
  const id = res.meta.last_row_id;
  return json({ ok: true, id, url: "/media/" + id + "/" + name, tipo, tam: size });
}

export async function onRequestDelete({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return json({ ok: false, error: "bad-id" }, 400);
  const row = await env.DB.prepare("SELECT clave, almacen FROM archivos WHERE id = ?").bind(id).first();
  if (row && row.almacen === "r2" && env.MEDIA && row.clave) await env.MEDIA.delete(row.clave);
  await env.DB.prepare("DELETE FROM archivos WHERE id = ?").bind(id).run();
  await purge(request);
  return json({ ok: true });
}
