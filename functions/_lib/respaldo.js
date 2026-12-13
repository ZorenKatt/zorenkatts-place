// Respaldo del contenido: exportar todo a un JSON y restaurarlo desde ese mismo archivo.
// Incluye las tablas editables del panel, los ajustes, los mensajes del buzón y los datos de los archivos
// guardados en R2. Los archivos en sí (imágenes y PDF) se quedan en R2; este respaldo solo recuerda dónde están.
import { clean } from "./util.js";
import { TABLES, SETTINGS, coerce, purge } from "./admin.js";

const FORMATO = "zorens-place-respaldo";
const MAX_FILAS = 2000;

export async function exportar(env) {
  const nombres = Object.keys(TABLES);
  const res = await env.DB.batch([
    ...nombres.map((n) => env.DB.prepare(`SELECT * FROM ${n} ORDER BY id LIMIT ${MAX_FILAS}`)),
    env.DB.prepare("SELECT clave, valor FROM ajustes"),
    env.DB.prepare("SELECT id, nombre, tipo, tam, creado, almacen, clave FROM archivos ORDER BY id LIMIT 5000")
  ]);
  let buzon = [];
  try { buzon = (await env.DB.prepare("SELECT name, message, created_at, approved FROM guestbook ORDER BY id LIMIT 5000").all()).results; } catch (e) { /* sin tabla del buzón */ }
  const tablas = {};
  nombres.forEach((n, i) => { tablas[n] = res[i].results; });
  const k = nombres.length;
  const archivos = res[k + 1].results;
  return {
    formato: FORMATO, version: 1, creado: new Date().toISOString(),
    tablas,
    ajustes: Object.fromEntries(res[k].results.map((r) => [r.clave, r.valor])),
    archivos: archivos.filter((a) => a.almacen === "r2"),
    buzon,
    aviso: { archivos_en_d1_sin_incluir: archivos.filter((a) => a.almacen !== "r2").length }
  };
}

/* Convierte una fila del respaldo en columnas válidas; null si no sirve. */
function fila(def, row) {
  if (!row || typeof row !== "object") return null;
  const cols = [], vals = [];
  const id = Number(row.id);
  if (Number.isInteger(id) && id > 0) { cols.push("id"); vals.push(id); }
  for (const [k, d] of Object.entries(def.f)) {
    if (!(k in row)) { if (d.req) return null; continue; }
    const v = coerce(d, row[k]);
    if (v === undefined) { if (d.req) return null; continue; }
    if (v === null) continue;
    cols.push(k); vals.push(v);
  }
  return cols.length ? { cols, vals } : null;
}

/* Prepara todo antes de tocar la base; si el archivo no es un respaldo, no se borra nada. */
export async function restaurar(env, request, b) {
  const r = b && b.backup;
  if (!b || b.confirmar !== true) return { error: "need-confirm", status: 400 };
  if (!r || r.formato !== FORMATO || typeof r.tablas !== "object" || !r.tablas) return { error: "bad-backup", status: 400 };

  const stmts = [], resumen = {};
  for (const [nombre, def] of Object.entries(TABLES)) {
    if (!Array.isArray(r.tablas[nombre])) continue;
    stmts.push(env.DB.prepare(`DELETE FROM ${nombre}`));
    let n = 0;
    for (const row of r.tablas[nombre].slice(0, MAX_FILAS)) {
      const f = fila(def, row);
      if (!f) continue;
      stmts.push(env.DB.prepare(`INSERT INTO ${nombre} (${f.cols.join(",")}) VALUES (${f.cols.map(() => "?").join(",")})`).bind(...f.vals));
      n++;
    }
    resumen[nombre] = n;
  }
  if (r.ajustes && typeof r.ajustes === "object") {
    stmts.push(env.DB.prepare("DELETE FROM ajustes"));
    let n = 0;
    for (const [k, max] of Object.entries(SETTINGS)) {
      const v = clean(r.ajustes[k], max);
      if (!v) continue;
      stmts.push(env.DB.prepare("INSERT INTO ajustes (clave, valor) VALUES (?, ?)").bind(k, v)); n++;
    }
    resumen.ajustes = n;
  }
  if (Array.isArray(r.archivos)) {
    let n = 0;
    for (const a of r.archivos.slice(0, 5000)) {
      const id = Number(a && a.id);
      if (!a || !Number.isInteger(id) || id < 1 || a.almacen !== "r2" || typeof a.clave !== "string" || !a.clave) continue;
      stmts.push(env.DB.prepare("INSERT OR REPLACE INTO archivos (id, nombre, tipo, tam, creado, almacen, clave) VALUES (?, ?, ?, ?, ?, 'r2', ?)")
        .bind(id, clean(a.nombre, 200) || "archivo", clean(a.tipo, 80) || "application/octet-stream", Math.max(0, Number(a.tam) || 0), Number(a.creado) || Date.now(), clean(a.clave, 300)));
      n++;
    }
    resumen.archivos = n;
  }
  if (Array.isArray(r.buzon)) {
    const vacio = (await env.DB.prepare("SELECT COUNT(*) AS n FROM guestbook").first()).n === 0;
    if (vacio) {
      let n = 0;
      for (const m of r.buzon.slice(0, 5000)) {
        const name = clean(m && m.name, 60), message = clean(m && m.message, 1000);
        if (!name || !message) continue;
        stmts.push(env.DB.prepare("INSERT INTO guestbook (name, message, created_at, approved) VALUES (?, ?, ?, ?)").bind(name, message, Number(m.created_at) || Date.now(), m.approved ? 1 : 0));
        n++;
      }
      resumen.buzon = n;
    }
  }
  if (!Object.keys(resumen).length) return { error: "bad-backup", status: 400 };
  for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
  await purge(request);
  return { ok: true, resumen };
}

/* ---- Copias guardadas en R2 (carpeta respaldos/) ---- */
const PREFIJO = "respaldos/", CONSERVAR = 10, CADA_DIAS = 7;
export const claveValida = (k) => typeof k === "string" && /^respaldos\/[\w.-]{3,80}\.json$/.test(k);

export async function listarR2(env) {
  if (!env.MEDIA) return [];
  const l = await env.MEDIA.list({ prefix: PREFIJO, limit: 100 });
  return l.objects.map((o) => ({ clave: o.key, tam: o.size, fecha: new Date(o.uploaded).getTime() })).sort((a, b) => b.fecha - a.fecha);
}

export async function guardarR2(env, motivo) {
  if (!env.MEDIA) return null;
  const d = await exportar(env);
  const clave = `${PREFIJO}${motivo}-${d.creado.replace(/[-:]/g, "").slice(0, 15).replace("T", "-")}.json`;
  await env.MEDIA.put(clave, JSON.stringify(d), { httpMetadata: { contentType: "application/json" } });
  const todas = await listarR2(env);
  const sobran = todas.slice(CONSERVAR);
  if (sobran.length) await env.MEDIA.delete(sobran.map((o) => o.clave));
  return clave;
}

/* Sin cron en Pages: cuando se abre el panel, si la última copia tiene más de 7 días, se crea otra. */
export async function respaldoAutomatico(env) {
  if (!env.MEDIA || !env.DB) return null;
  const ult = (await listarR2(env))[0];
  if (ult && Date.now() - ult.fecha < CADA_DIAS * 86400000) return null;
  return guardarR2(env, "auto");
}
