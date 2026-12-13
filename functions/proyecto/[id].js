// GET /proyecto/<slug o id>  →  página propia de un proyecto publicado.
import { ensureSchema } from "../_lib/admin.js";
import { hoy, VISIBLE } from "../_lib/programar.js";
import { parseLinks, splitTags } from "../_lib/datos.js";
import { pagina, noEncontrada, esc, parrafos } from "../_lib/pagina.js";

export async function onRequestGet({ request, env, params }) {
  const clave = String(params.id || "").slice(0, 80);
  if (!env.DB || !clave) return noEncontrada(request, env);
  let p;
  try {
    await ensureSchema(env);
    const num = /^\d+$/.test(clave) ? Number(clave) : -1;
    p = await env.DB.prepare(`SELECT id, slug, titulo, categoria, descripcion, descripcion_larga, etiquetas, estado, actualizado, progreso, enlaces FROM proyectos WHERE (slug = ? OR id = ?) AND ${VISIBLE} ORDER BY (slug = ?) DESC LIMIT 1`).bind(clave, num, await hoy(env), clave).first();
  } catch (e) { return noEncontrada(request, env); }
  if (!p) return noEncontrada(request, env);
  const origin = new URL(request.url).origin, ruta = "/proyecto/" + encodeURIComponent(p.slug || p.id);
  const tags = splitTags(p.etiquetas), links = parseLinks(p.enlaces);
  const prog = p.progreso != null && p.progreso !== "" ? Math.max(0, Math.min(100, Math.round(Number(p.progreso) || 0))) : null;
  const cuerpo = `<article class="pg">
<span class="cat">${esc(p.categoria || "Proyecto")}</span>
<h1>${esc(p.titulo)}</h1>
<p class="fecha">${esc([p.estado, p.actualizado ? "Actualizado: " + p.actualizado : ""].filter(Boolean).join(" · "))}</p>
<div class="texto">${parrafos(p.descripcion_larga || p.descripcion)}</div>
${prog != null ? `<div class="progreso" role="img" aria-label="${prog}% completado"><i style="width:${prog}%"></i></div><p class="fecha">${prog}% completado</p>` : ""}
${tags.length ? `<p class="tags">${tags.map((t) => `<span class="cat">${esc(t)}</span>`).join(" ")}</p>` : ""}
${links.length ? `<p class="enlaces">${links.map((l) => `<a class="back" href="${esc(l.url)}"${/^https?:/i.test(l.url) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(l.label)}</a>`).join(" ")}</p>` : ""}
</article>
<p class="mas"><a href="/#proyectos">Ver todos los proyectos</a></p>`;
  return pagina(request, {
    lectura: true, titulo: p.titulo, descripcion: p.descripcion || p.descripcion_larga || "Proyecto de Zoren's Place", ruta, cuerpo, tipo: "website", volver: "/#proyectos", volverTexto: "← Proyectos",
    jsonld: { "@context": "https://schema.org", "@type": "CreativeWork", name: p.titulo, description: String(p.descripcion || p.descripcion_larga || "").slice(0, 300), url: origin + ruta, keywords: tags.join(", ") || undefined, inLanguage: "es", author: { "@type": "Person", name: "ZorenKatt" } }
  });
}
