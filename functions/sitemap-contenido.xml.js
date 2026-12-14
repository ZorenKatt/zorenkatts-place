// GET /sitemap-contenido.xml  →  páginas de novedades y proyectos publicados (el mapa principal es el estático /sitemap.xml).
import { ensureSchema } from "./_lib/admin.js";
import { hoy, VISIBLE } from "./_lib/programar.js";

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  const u = (ruta, prio, fecha) => `<url><loc>${origin}${ruta}</loc>${fecha ? `<lastmod>${fecha}</lastmod>` : ""}<priority>${prio}</priority></url>`;
  let ultima = "", paginas = "", ahora = "";
  if (env.DB) {
    try {
      await ensureSchema(env);
      const r = await env.DB.prepare("SELECT MAX(fecha) AS f FROM novedades WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?)").bind(await hoy(env)).first();
      if (r && /^\d{4}-\d{2}-\d{2}$/.test(r.f || "")) ultima = r.f;
      const dia = await hoy(env);
      const ah = await env.DB.prepare("SELECT valor FROM ajustes WHERE clave = 'ahora_items'").first();
      if (ah && String(ah.valor || "").trim()) ahora = u("/ahora", "0.5");
      const [nov, pro] = await env.DB.batch([
        env.DB.prepare(`SELECT id, fecha FROM novedades WHERE ${VISIBLE} ORDER BY fecha DESC, id DESC LIMIT 500`).bind(dia),
        env.DB.prepare(`SELECT id, slug FROM proyectos WHERE ${VISIBLE} ORDER BY orden, id LIMIT 100`).bind(dia)
      ]);
      paginas = nov.results.map((n) => u("/novedad/" + n.id, "0.5", /^\d{4}-\d{2}-\d{2}$/.test(n.fecha) ? n.fecha : "")).join("") +
        pro.results.map((p) => u("/proyecto/" + encodeURIComponent(p.slug || p.id), "0.6")).join("");
    } catch (e) { /* sin fecha */ }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    u("/", "1.0", ultima) + u("/novedades", "0.6", ultima) + u("/links", "0.4") + ahora + paginas + `</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
