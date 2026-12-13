// /api/contenido — data/content.js con el contenido de D1 (panel /admin) mezclado al final.
//  - Una lista vacía en D1 deja lo que diga data/content.js; si D1 falla, el sitio sigue con el archivo.
//  - Cada lista puede salir de "repo", "d1" o "mezcla" (ajustes fuente_*; ver README).
//  - La respuesta vive 60 s en la caché del borde; con Ctrl+Shift+R se salta. El panel la borra al guardar.

import { ensureSchema } from "../_lib/admin.js";
import { hoy } from "../_lib/programar.js";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const TTL = 60;

/* Enlaces de un proyecto: una línea por enlace, "Texto | URL | icono (opcional)". */
function parseLinks(raw) {
  const out = [];
  for (const line of text(raw).split(/\r?\n/)) {
    const [label, url, icon] = line.split("|").map((x) => x.trim());
    if (!label || !url || !/^(https?:\/\/[^\s]+|\/[^\s]*|#[^\s]*|mailto:[^\s]+)$/i.test(url)) continue;
    out.push({ label, url, icon: icon || "link" });
    if (out.length >= 6) break;
  }
  return out;
}
function splitTags(raw) { return text(raw).split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12); }

function text(v) { return v == null ? "" : String(v); }
function opt(o, k, v) { if (v != null && String(v).trim() !== "") o[k] = String(v); }

function monthKey(fecha) {
  const m = /^(\d{4})-(\d{2})/.exec(text(fecha));
  if (!m) return "sin-fecha";
  return (MESES[+m[2] - 1] || "mes") + "-" + m[1];
}

async function readLive(env) {
  await ensureSchema(env);
  const dia = await hoy(env);
  const [nov, ava, rut, aj, gal, lib, pro, red, ver, fec] = await env.DB.batch([
    env.DB.prepare("SELECT fecha, titulo, descripcion, categoria, icono FROM novedades WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?) ORDER BY fecha DESC, id DESC LIMIT 200").bind(dia),
    env.DB.prepare("SELECT fecha, titulo, texto, etiqueta, proyecto, imagen, imagen_alt, enlace_texto, enlace_url FROM avances WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?) ORDER BY fecha DESC, id DESC LIMIT 200").bind(dia),
    env.DB.prepare("SELECT tipo, texto, progreso FROM ruta WHERE publicado = 1 ORDER BY orden ASC, id ASC LIMIT 100"),
    env.DB.prepare("SELECT clave, valor FROM ajustes"),
    env.DB.prepare("SELECT src, alt, leyenda FROM galeria WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?) ORDER BY orden ASC, id DESC LIMIT 300").bind(dia),
    env.DB.prepare("SELECT slug, titulo, subtitulo, descripcion, estado, anio, etiquetas, portada, archivo, paginas FROM libros WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?) ORDER BY orden ASC, id ASC LIMIT 100").bind(dia),
    env.DB.prepare("SELECT slug, titulo, icono, categoria, descripcion, descripcion_larga, etiquetas, estado, actualizado, progreso, enlaces FROM proyectos WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?) ORDER BY orden ASC, id ASC LIMIT 100").bind(dia),
    env.DB.prepare("SELECT nombre, url, icono, nota FROM redes WHERE publicado = 1 ORDER BY orden ASC, id ASC LIMIT 40"),
    env.DB.prepare("SELECT version, nombre, cuando, actual, detalle FROM versiones WHERE publicado = 1 ORDER BY orden ASC, id DESC LIMIT 60"),
    env.DB.prepare("SELECT mes, dia, anio, nombre, tipo, icono FROM fechas WHERE publicado = 1 ORDER BY mes ASC, dia ASC, id ASC LIMIT 200")
  ]);
  const live = {};

  if (nov.results.length) {
    const updates = {};
    for (const r of nov.results) {
      (updates[monthKey(r.fecha)] = updates[monthKey(r.fecha)] || []).push({
        date: text(r.fecha), title: text(r.titulo), description: text(r.descripcion), category: text(r.categoria) || "Sitio", icon: text(r.icono) || "campaign"
      });
    }
    live.updates = updates;
  }

  if (ava.results.length) {
    live.feed = ava.results.map((r) => {
      const o = { date: text(r.fecha), text: text(r.texto) };
      opt(o, "title", r.titulo); opt(o, "tag", r.etiqueta); opt(o, "project", r.proyecto);
      opt(o, "image", r.imagen); opt(o, "imageAlt", r.imagen_alt);
      if (r.enlace_url) o.link = { label: text(r.enlace_texto) || "Leer más", url: text(r.enlace_url) };
      return o;
    });
  }

  if (rut.results.length) {
    const ruta = { now: [], next: [], done: [] };
    for (const r of rut.results) {
      const p = Math.max(0, Math.min(100, Math.round(Number(r.progreso) || 0)));
      if (r.tipo === "ahora") ruta.now.push({ t: text(r.texto), p });
      else if (r.tipo === "siguiente") ruta.next.push({ t: text(r.texto), p });
      else if (r.tipo === "hecho") ruta.done.push(text(r.texto));
    }
    live.ruta = ruta;
  }

  if (gal.results.length) live.gallery = gal.results.map((r) => { const o = { src: text(r.src) }; opt(o, "alt", r.alt); opt(o, "caption", r.leyenda); return o; });

  if (lib.results.length) {
    live.books = lib.results.map((r, i) => {
      const o = { id: text(r.slug) || "libro-" + (i + 1), title: text(r.titulo) };
      opt(o, "subtitle", r.subtitulo); opt(o, "description", r.descripcion); opt(o, "status", r.estado);
      if (r.anio) o.year = Number(r.anio);
      const tags = text(r.etiquetas).split(",").map((x) => x.trim()).filter(Boolean);
      if (tags.length) o.tags = tags;
      opt(o, "cover", r.portada); opt(o, "file", r.archivo);
      if (r.paginas) o.pages = Number(r.paginas);
      return o;
    });
  }

  if (pro.results.length) {
    live.projects = pro.results.map((r, i) => {
      const o = { id: text(r.slug) || "proyecto-" + (i + 1), title: text(r.titulo), icon: text(r.icono) || "pets" };
      opt(o, "category", r.categoria); opt(o, "description", r.descripcion); opt(o, "longDescription", r.descripcion_larga);
      const tags = splitTags(r.etiquetas); if (tags.length) o.tags = tags;
      opt(o, "status", r.estado); opt(o, "lastUpdated", r.actualizado);
      if (r.progreso != null && r.progreso !== "") o.progress = Math.max(0, Math.min(100, Math.round(Number(r.progreso) || 0)));
      o.links = parseLinks(r.enlaces);
      return o;
    });
  }

  if (red.results.length) {
    live.social = red.results.map((r) => { const o = { name: text(r.nombre), url: text(r.url), icon: text(r.icono) || "link" }; opt(o, "note", r.nota); return o; });
  }

  if (ver.results.length) {
    live.versions = ver.results.map((r) => ({
      v: text(r.version), name: text(r.nombre), when: text(r.cuando), now: !!r.actual,
      items: text(r.detalle).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 12).map((l) => {
        const k = l.indexOf("|");
        return k > 0 ? [l.slice(0, k).trim(), l.slice(k + 1).trim()] : [text(r.version), l];
      })
    }));
  }

  if (fec.results.length) live.fechas = fec.results.map((r) => ({ m: r.mes, d: r.dia, y: r.anio || 0, name: text(r.nombre), kind: text(r.tipo), ic: text(r.icono) || "celebration" }));

  const set = {};
  for (const r of aj.results) set[r.clave] = r.valor;
  if (set.estado_texto) live.status = { text: text(set.estado_texto), icon: text(set.estado_icono) || "code" };
  if (set.rol) live.role = text(set.rol);
  if (set.tagline) live.tagline = text(set.tagline);
  if (set.acerca_texto) live.bio = String(set.acerca_texto).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
  if (set.acerca_habilidades) live.skills = String(set.acerca_habilidades).split(/\n/).map((x) => x.trim()).filter(Boolean).slice(0, 30);
  if (set.aviso_texto) live.aviso = { text: text(set.aviso_texto), url: text(set.aviso_url), until: text(set.aviso_hasta) };
  if (set.contact_email) live.contact = { email: text(set.contact_email), subject: text(set.contact_subject) };
  const modes = {};
  for (const k of ["novedades", "avances", "galeria", "libros", "ruta", "estado", "proyectos", "redes", "versiones"]) if (set["fuente_" + k]) modes[k] = set["fuente_" + k];
  if (Object.keys(modes).length) live.fuentes = modes;

  return live;
}

function mergeScript(live) {
  const json = JSON.stringify(live).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  // Modos por lista: "repo" (solo el archivo), "mezcla" (archivo + D1) o "d1" (solo D1).
  // Prioridad: ajustes del panel /admin > fuentes de data/content.js > mezcla.
  return "\n;(function(){var L=" + json + ",S=window.SITE;if(!S)return;" +
    "var F={};var a=S.fuentes||{},b=L.fuentes||{},k;for(k in a)F[k]=a[k];for(k in b)F[k]=b[k];" +
    "function M(n,d){var m=F[n]||d;return m==='repo'||m==='d1'||m==='mezcla'?m:d}" +
    "var MS=" + JSON.stringify(MESES) + ";" +
    "function ord(k){var p=String(k).split('-'),i=MS.indexOf(p[0]),y=parseInt(p[1],10);return i<0||!y?-1:y*12+i}" +
    "var m=M('novedades','mezcla');" +
    "if(L.updates&&m!=='repo'){if(m==='d1'||!S.updates)S.updates=L.updates;else{var u={},o=S.updates;for(k in o)u[k]=o[k].slice();for(k in L.updates)u[k]=L.updates[k].concat(u[k]||[]);" +
      "var keys=Object.keys(u).sort(function(x,y){return ord(y)-ord(x)}),r={};keys.forEach(function(q){r[q]=u[q]});S.updates=r}}" +
    "m=M('avances','mezcla');" +
    "if(L.feed&&m!=='repo'){S.feed=(m==='d1'||!S.feed?[]:S.feed).concat(L.feed).map(function(x,i){return[x,i]}).sort(function(x,y){return String(y[0].date).localeCompare(String(x[0].date))||x[1]-y[1]}).map(function(x){return x[0]})}" +
    "m=M('galeria','mezcla');" +
    "if(L.gallery&&m!=='repo')S.gallery=m==='d1'?L.gallery:L.gallery.concat(S.gallery||[]);" +
    "m=M('libros','mezcla');" +
    "if(L.books&&m!=='repo'){if(m==='d1')S.books=L.books;else{var ids={};L.books.forEach(function(x){ids[x.id]=1});S.books=(S.books||[]).filter(function(x){return!ids[x.id]}).concat(L.books)}}" +
    "m=M('ruta','repo');" +
    "if(L.ruta&&m!=='repo'){S.ruta=S.ruta||{};['now','next','done'].forEach(function(q){if(L.ruta[q]&&L.ruta[q].length)S.ruta[q]=L.ruta[q]})}" +
    "m=M('proyectos','d1');" +
    "if(L.projects&&m!=='repo'){if(m==='mezcla'){var pid={};L.projects.forEach(function(x){pid[x.id]=1});S.projects=L.projects.concat((S.projects||[]).filter(function(x){return!pid[x.id]}))}else S.projects=L.projects}" +
    "if(L.social&&M('redes','d1')!=='repo')S.social=L.social;" +
    "if(L.versions&&M('versiones','d1')!=='repo'){S.ruta=S.ruta||{};S.ruta.versions=L.versions}" +
    "if(L.fechas)S.fechas=L.fechas;" +
    "if(L.role)S.role=L.role;" +
    "if(L.status&&M('estado','repo')!=='repo')S.status=L.status;" +
    "if(L.tagline)S.tagline=L.tagline;if(L.bio)S.bio=L.bio;if(L.skills)S.skills=L.skills;if(L.aviso)S.aviso=L.aviso;" +
    "if(L.contact){S.contact=S.contact||{};if(L.contact.email)S.contact.email=L.contact.email;if(L.contact.subject)S.contact.subject=L.contact.subject}" +
    "})();\n";
}

async function etagOf(body) {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(body));
  return '"' + [...new Uint8Array(buf)].slice(0, 10).map((b) => b.toString(16).padStart(2, "0")).join("") + '"';
}

function reply(request, body, etag) {
  const headers = {
    "Content-Type": "text/javascript; charset=utf-8",
    "Cache-Control": "public, max-age=0, must-revalidate",
    ETag: etag
  };
  if (request.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers });
  return new Response(body, { headers });
}

export async function onRequestGet({ request, env, waitUntil }) {
  const asset = await env.ASSETS.fetch(new URL("/data/content.js", request.url));
  if (!asset.ok || !env.DB) return asset;

  const bypass = (request.headers.get("Cache-Control") || "").includes("no-cache");   // Ctrl+Shift+R
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const key = new Request(new URL(request.url).origin + "/__vivo/content.js");

  if (cache && !bypass) {
    const hit = await cache.match(key);
    if (hit) return reply(request, await hit.text(), hit.headers.get("ETag"));
  }

  const base = await asset.text();
  let body = base;
  try {
    await ensureSchema(env);
    const live = await readLive(env);
    if (Object.keys(live).length) body = base + mergeScript(live);
  } catch (e) {
    body = base;                       // sin tablas todavía o D1 caído: contenido del archivo
  }
  const etag = await etagOf(body);

  if (cache) {
    const put = cache.put(key, new Response(body, { headers: { "Cache-Control": "public, max-age=" + TTL, ETag: etag } }));
    if (waitUntil) waitUntil(put); else await put;
  }
  return reply(request, body, etag);
}
