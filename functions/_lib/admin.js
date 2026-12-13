// Utilidades del panel /admin: protección, esquema de la base de datos y tablas editables.
import { json, clean, isAdmin, ipHash } from "./util.js";

/* Acceso al panel: contraseña correcta y, además, límite de intentos fallidos por IP anonimizada
   (MAX_FALLOS en VENTANA_MS; pasado el límite se responde 429 aunque la contraseña sea buena). */
const MAX_FALLOS = 8, VENTANA_MS = 15 * 60 * 1000;
export async function guard(request, env) {
  const ok = isAdmin(request, env);
  if (ok === null) return json({ ok: false, error: "admin-disabled" }, 503);
  if (!env.DB) return json({ ok: false, error: "no-db" }, 503);
  await ensureSchema(env);
  const ip = await ipHash(request, env), ahora = Date.now();
  const f = await env.DB.prepare("SELECT COUNT(*) AS n, MIN(t) AS desde FROM login_fallos WHERE ip_hash = ? AND t > ?").bind(ip, ahora - VENTANA_MS).first();
  if (f && f.n >= MAX_FALLOS) {
    const espera = Math.max(1, Math.ceil((f.desde + VENTANA_MS - ahora) / 1000));
    return json({ ok: false, error: "too-many", retry: espera }, 429, { "Retry-After": String(espera) });
  }
  if (!ok) {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO login_fallos (ip_hash, t) VALUES (?, ?)").bind(ip, ahora),
      env.DB.prepare("DELETE FROM login_fallos WHERE t < ?").bind(ahora - 24 * 3600 * 1000)
    ]);
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  return null;
}

/* Tablas que el panel puede crear sola (CREATE IF NOT EXISTS: no borra nada). */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS novedades (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, titulo TEXT NOT NULL, descripcion TEXT NOT NULL DEFAULT '', categoria TEXT NOT NULL DEFAULT 'Sitio', icono TEXT NOT NULL DEFAULT 'campaign', publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS avances (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, titulo TEXT, texto TEXT NOT NULL, etiqueta TEXT, proyecto TEXT, imagen TEXT, imagen_alt TEXT, enlace_texto TEXT, enlace_url TEXT, publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS ruta (id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL CHECK (tipo IN ('ahora','siguiente','hecho')), texto TEXT NOT NULL, progreso INTEGER NOT NULL DEFAULT 0, orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS fechas (id INTEGER PRIMARY KEY AUTOINCREMENT, mes INTEGER NOT NULL, dia INTEGER NOT NULL, anio INTEGER NOT NULL DEFAULT 0, nombre TEXT NOT NULL, tipo TEXT NOT NULL DEFAULT 'personal', icono TEXT NOT NULL DEFAULT 'celebration', publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS login_fallos (ip_hash TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_login_fallos ON login_fallos (ip_hash, t)`,
  `CREATE TABLE IF NOT EXISTS galeria (id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', leyenda TEXT NOT NULL DEFAULT '', orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS libros (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL DEFAULT '', titulo TEXT NOT NULL, subtitulo TEXT NOT NULL DEFAULT '', descripcion TEXT NOT NULL DEFAULT '', estado TEXT NOT NULL DEFAULT '', anio INTEGER, etiquetas TEXT NOT NULL DEFAULT '', portada TEXT NOT NULL DEFAULT '', archivo TEXT NOT NULL DEFAULT '', paginas INTEGER, orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS archivos (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, tipo TEXT NOT NULL, tam INTEGER NOT NULL DEFAULT 0, creado INTEGER NOT NULL, almacen TEXT NOT NULL DEFAULT 'd1', clave TEXT, datos TEXT)`,
  `CREATE TABLE IF NOT EXISTS proyectos (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL DEFAULT '', titulo TEXT NOT NULL, icono TEXT NOT NULL DEFAULT 'pets', categoria TEXT NOT NULL DEFAULT '', descripcion TEXT NOT NULL DEFAULT '', descripcion_larga TEXT NOT NULL DEFAULT '', etiquetas TEXT NOT NULL DEFAULT '', estado TEXT NOT NULL DEFAULT '', actualizado TEXT NOT NULL DEFAULT '', progreso INTEGER, enlaces TEXT NOT NULL DEFAULT '', orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS redes (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, url TEXT NOT NULL, icono TEXT NOT NULL DEFAULT 'link', nota TEXT NOT NULL DEFAULT '', orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS versiones (id INTEGER PRIMARY KEY AUTOINCREMENT, version TEXT NOT NULL, nombre TEXT NOT NULL, cuando TEXT NOT NULL DEFAULT '', actual INTEGER NOT NULL DEFAULT 0, detalle TEXT NOT NULL DEFAULT '', orden INTEGER NOT NULL DEFAULT 0, publicado INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS papelera (id INTEGER PRIMARY KEY AUTOINCREMENT, tabla TEXT NOT NULL, fila TEXT NOT NULL, borrado INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS visitas (dia TEXT NOT NULL, ruta TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dia, ruta))`,
  `CREATE TABLE IF NOT EXISTS visitantes (dia TEXT NOT NULL, h TEXT NOT NULL, PRIMARY KEY (dia, h))`
];
const listos = new WeakSet();   // una comprobación por base de datos y proceso
export async function ensureSchema(env) {
  if (!env.DB || listos.has(env.DB)) return;
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  // Columna añadida en la v4.10 (publicación programada); si ya existe, el ALTER falla y se ignora.
  for (const t of ["novedades", "avances", "proyectos", "libros", "galeria"]) {
    try { await env.DB.prepare(`ALTER TABLE ${t} ADD COLUMN publicar_en TEXT NOT NULL DEFAULT ''`).run(); } catch (e) { /* ya existe */ }
  }
  listos.add(env.DB);
}

/* Columnas permitidas por tabla: t = tipo, max = largo, req = obligatorio. */
const txt = (max, req) => ({ t: "text", max, req });
const num = (min, max) => ({ t: "int", min, max });
const bool = { t: "bool" };
const url = (max, req) => ({ t: "url", max, req });
const prog = { t: "date", opt: 1 };
export const TABLES = {
  novedades: {
    order: "fecha DESC, id DESC",
    f: { fecha: { t: "date", req: 1 }, titulo: txt(140, 1), descripcion: txt(1200), categoria: txt(40), icono: txt(40), publicar_en: prog, publicado: bool }
  },
  avances: {
    order: "fecha DESC, id DESC",
    f: { fecha: { t: "date", req: 1 }, titulo: txt(140), texto: txt(2000, 1), etiqueta: txt(40), proyecto: txt(60), imagen: txt(400), imagen_alt: txt(200), enlace_texto: txt(60), enlace_url: txt(400), publicar_en: prog, publicado: bool }
  },
  ruta: {
    order: "CASE tipo WHEN 'ahora' THEN 0 WHEN 'siguiente' THEN 1 ELSE 2 END, orden ASC, id ASC",
    f: { tipo: { t: "enum", opts: ["ahora", "siguiente", "hecho"], req: 1 }, texto: txt(200, 1), progreso: num(0, 100), orden: num(-9999, 9999), publicado: bool }
  },
  galeria: {
    order: "orden ASC, id DESC",
    f: { src: txt(400, 1), alt: txt(200), leyenda: txt(200), orden: num(-9999, 9999), publicar_en: prog, publicado: bool }
  },
  libros: {
    order: "orden ASC, id ASC",
    f: { slug: txt(60), titulo: txt(140, 1), subtitulo: txt(100), descripcion: txt(1200), estado: txt(40), anio: num(1900, 2200), etiquetas: txt(200), portada: txt(400), archivo: txt(400), paginas: num(0, 99999), orden: num(-9999, 9999), publicar_en: prog, publicado: bool }
  }  ,
  proyectos: {
    order: "orden ASC, id ASC",
    f: { slug: txt(60), titulo: txt(100, 1), icono: txt(40), categoria: txt(40), descripcion: txt(300), descripcion_larga: txt(2000), etiquetas: txt(200), estado: txt(40), actualizado: txt(40), progreso: num(0, 100), enlaces: txt(800), orden: num(-9999, 9999), publicar_en: prog, publicado: bool }
  },
  redes: {
    order: "orden ASC, id ASC",
    f: { nombre: txt(40, 1), url: url(400, 1), icono: txt(40), nota: txt(200), orden: num(-9999, 9999), publicado: bool }
  },
  fechas: {
    order: "mes ASC, dia ASC, id ASC",
    f: { mes: { t: "int", min: 1, max: 12, req: 1 }, dia: { t: "int", min: 1, max: 31, req: 1 }, anio: num(0, 2200), nombre: txt(80, 1), tipo: { t: "enum", opts: ["personal", "fecha", "festivo"], req: 1 }, icono: txt(40), publicado: bool }
  },
  versiones: {
    order: "orden ASC, id DESC",
    f: { version: txt(12, 1), nombre: txt(100, 1), cuando: txt(40), actual: bool, detalle: txt(1200), orden: num(-9999, 9999), publicado: bool }
  }

};

/* Convierte lo que llega del navegador al valor que se guarda; devuelve undefined si no es válido. */
export function coerce(def, v) {
  if (def.t === "bool") return v === true || v === 1 || v === "1" ? 1 : 0;
  if (def.t === "int") {
    if (v === "" || v == null) return null;
    const n = Math.round(Number(v));
    if (!Number.isFinite(n)) return undefined;
    return Math.max(def.min, Math.min(def.max, n));
  }
  if (def.t === "date") { const s = clean(v, 10); if (def.opt && !s) return ""; return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined; }
  if (def.t === "url") { const s = clean(v, def.max); if (!s) return def.req ? undefined : ""; return /^(https?:\/\/[^\s]+|\/[^\s]*|#[^\s]*|mailto:[^\s]+)$/i.test(s) ? s : undefined; }
  if (def.t === "enum") { const s = clean(v, 20); return def.opts.includes(s) ? s : undefined; }
  const s = clean(v, def.max);
  if (def.req && !s) return undefined;
  return s;
}

/* Ajustes sueltos que el panel puede escribir. */
export const SETTINGS = {
  estado_texto: 140, estado_icono: 40, tagline: 240, contact_email: 120, contact_subject: 120, aviso_texto: 200, aviso_url: 400, aviso_hasta: 10,
  fuente_novedades: 8, fuente_avances: 8, fuente_galeria: 8, fuente_libros: 8, fuente_ruta: 8, fuente_estado: 8,
  acerca_texto: 4000, acerca_habilidades: 1200, rol: 200,
  fuente_proyectos: 8, fuente_redes: 8, fuente_versiones: 8, zona_horas: 4, ahora_items: 2000, ahora_fecha: 10
};

/* Borra la copia en caché del contenido para que los cambios se vean al instante. */
export async function purge(request) {
  try {
    if (typeof caches !== "undefined") { const o = new URL(request.url).origin; await caches.default.delete(new Request(o + "/__vivo/content.js")); await caches.default.delete(new Request(o + "/__vivo/ld.json")); }
  } catch (e) { /* no pasa nada: caduca sola en 60 s */ }
}
