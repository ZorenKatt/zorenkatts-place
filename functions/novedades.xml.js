// GET /novedades.xml  →  RSS con las novedades publicadas en el panel.
// Sirve para seguir la página desde un lector de noticias (Feedly, Thunderbird, etc.).
import { hoy } from "./_lib/programar.js";
import { ensureSchema } from "./_lib/admin.js";

const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  let rows = [];
  if (env.DB) {
    try {
      await ensureSchema(env);
      rows = (await env.DB.prepare("SELECT id, fecha, titulo, descripcion, categoria FROM novedades WHERE publicado = 1 AND (publicar_en = '' OR publicar_en <= ?) ORDER BY fecha DESC, id DESC LIMIT 30").bind(await hoy(env)).all()).results || [];
    } catch (e) { rows = []; }
  }
  const items = rows.map((r) => {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) ? new Date(r.fecha + "T12:00:00Z").toUTCString() : "";
    return `<item><title>${esc(r.titulo)}</title><link>${origin}/novedad/${r.id}</link><guid isPermaLink="true">${origin}/novedad/${r.id}</guid>` +
      (d ? `<pubDate>${d}</pubDate>` : "") + (r.categoria ? `<category>${esc(r.categoria)}</category>` : "") +
      `<description>${esc(r.descripcion)}</description></item>`;
  }).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Novedades de Zoren's Place</title><link>${origin}/novedades</link>` +
    `<description>Lo más reciente de Zoren's Place.</description><language>es</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
}
