// Datos estructurados (schema.org) de libros y proyectos publicados, para el <head> de la portada.
import { ensureSchema } from "./admin.js";
import { hoy, VISIBLE } from "./programar.js";
import { splitTags } from "./datos.js";

const AUTOR = { "@type": "Person", name: "ZorenKatt" };

export async function grafo(env, origin) {
  if (!env.DB) return null;
  try {
    await ensureSchema(env);
    const dia = await hoy(env);
    const [lib, pro] = await env.DB.batch([
      env.DB.prepare(`SELECT titulo, subtitulo, descripcion, anio, etiquetas, portada, paginas FROM libros WHERE ${VISIBLE} ORDER BY orden, id LIMIT 30`).bind(dia),
      env.DB.prepare(`SELECT id, slug, titulo, categoria, descripcion, etiquetas FROM proyectos WHERE ${VISIBLE} ORDER BY orden, id LIMIT 30`).bind(dia)
    ]);
    const abs = (u) => (/^https?:/i.test(u) ? u : origin + (u.startsWith("/") ? u : "/" + u));
    const nodos = [];
    for (const l of lib.results) {
      const o = { "@type": "Book", name: l.titulo, author: AUTOR, inLanguage: "es" };
      if (l.subtitulo) o.alternativeHeadline = l.subtitulo;
      if (l.descripcion) o.description = String(l.descripcion).slice(0, 300);
      if (l.anio) o.datePublished = String(l.anio);
      if (l.paginas) o.numberOfPages = Number(l.paginas);
      if (l.portada) o.image = abs(l.portada);
      const t = splitTags(l.etiquetas); if (t.length) o.keywords = t.join(", ");
      nodos.push(o);
    }
    for (const p of pro.results) {
      const o = { "@type": "CreativeWork", name: p.titulo, author: AUTOR, url: origin + "/proyecto/" + encodeURIComponent(p.slug || p.id), inLanguage: "es" };
      if (p.categoria) o.genre = p.categoria;
      if (p.descripcion) o.description = String(p.descripcion).slice(0, 300);
      const t = splitTags(p.etiquetas); if (t.length) o.keywords = t.join(", ");
      nodos.push(o);
    }
    return nodos.length ? { "@context": "https://schema.org", "@graph": nodos } : null;
  } catch (e) { return null; }
}
