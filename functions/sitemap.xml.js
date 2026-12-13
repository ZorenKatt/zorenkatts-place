// GET /sitemap.xml  →  mapa del sitio con la fecha de la última novedad publicada.
import { ensureSchema } from "./_lib/admin.js";
import { hoy } from "./_lib/programar.js";

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  let ultima = "";
  if (env.DB) {
    try {
      await ensureSchema(env);
      const r = await env.DB.prepare("SELECT MAX(fecha) AS f FROM novedades WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?)").bind(await hoy(env)).first();
      if (r && /^\d{4}-\d{2}-\d{2}$/.test(r.f || "")) ultima = r.f;
    } catch (e) { /* sin fecha */ }
  }
  const u = (ruta, prio, fecha) => `<url><loc>${origin}${ruta}</loc>${fecha ? `<lastmod>${fecha}</lastmod>` : ""}<priority>${prio}</priority></url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    u("/", "1.0", ultima) + u("/novedades", "0.6", ultima) + u("/links", "0.4") + `</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
