// GET /novedad/<id>  →  página propia de una novedad publicada (con vista previa para compartir y datos estructurados).
import { ensureSchema } from "../_lib/admin.js";
import { hoy, VISIBLE } from "../_lib/programar.js";
import { fechaLarga } from "../_lib/datos.js";
import { pagina, noEncontrada, esc, parrafos } from "../_lib/pagina.js";

export async function onRequestGet({ request, env, params }) {
  const id = Number(params.id);
  if (!env.DB || !Number.isInteger(id) || id < 1) return noEncontrada(request, env);
  let n, ant, sig;
  try {
    await ensureSchema(env);
    const dia = await hoy(env);
    n = await env.DB.prepare(`SELECT id, fecha, titulo, descripcion, categoria FROM novedades WHERE id = ? AND ${VISIBLE}`).bind(id, dia).first();
    if (!n) return noEncontrada(request, env);
    ant = await env.DB.prepare(`SELECT id, titulo FROM novedades WHERE ${VISIBLE} AND (fecha < ?2 OR (fecha = ?2 AND id < ?3)) ORDER BY fecha DESC, id DESC LIMIT 1`).bind(dia, n.fecha, n.id).first();
    sig = await env.DB.prepare(`SELECT id, titulo FROM novedades WHERE ${VISIBLE} AND (fecha > ?2 OR (fecha = ?2 AND id > ?3)) ORDER BY fecha ASC, id ASC LIMIT 1`).bind(dia, n.fecha, n.id).first();
  } catch (e) { return noEncontrada(request, env); }
  const origin = new URL(request.url).origin, ruta = "/novedad/" + n.id;
  const nav = (x, txt, cls) => (x ? `<a class="vecina ${cls}" href="/novedad/${x.id}"><small>${txt}</small>${esc(x.titulo)}</a>` : "");
  const cuerpo = `<article class="pg">
<span class="cat">${esc(n.categoria || "Novedad")}</span>
<h1>${esc(n.titulo)}</h1>
${fechaLarga(n.fecha) ? `<p class="fecha"><time datetime="${esc(n.fecha)}">${esc(fechaLarga(n.fecha))}</time></p>` : ""}
<div class="texto">${parrafos(n.descripcion)}</div>
</article>
<nav class="vecinas" aria-label="Otras novedades">${nav(ant, "Anterior", "izq")}${nav(sig, "Siguiente", "der")}</nav>
<p class="mas"><a href="/novedades">Ver todas las novedades</a></p>`;
  return pagina(request, {
    lectura: true, titulo: n.titulo, descripcion: n.descripcion || "Novedad de Zoren's Place", ruta, cuerpo, volver: "/novedades", volverTexto: "← Todas las novedades",
    jsonld: { "@context": "https://schema.org", "@type": "BlogPosting", headline: n.titulo, description: String(n.descripcion || "").slice(0, 300), datePublished: n.fecha, inLanguage: "es", mainEntityOfPage: origin + ruta, author: { "@type": "Person", name: "ZorenKatt" }, image: origin + "/assets/og.png" }
  });
}
