// Plantilla de las páginas que genera el servidor (una novedad, un proyecto) con su vista previa para redes y buscadores.
export const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const parrafos = (t) => String(t || "").split(/\n\s*\n|\r\n\s*\r\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("");
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'";
const TEMA = "(function(){var r=document.documentElement,t=null;try{t=localStorage.getItem('cp-theme')}catch(e){}if(t!=='light'&&t!=='dark')t=(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches)?'light':'dark';r.dataset.theme=t;var tm=null,un=false;try{tm=localStorage.getItem('cp-tema');un=localStorage.getItem('cp-unlocked')==='1'}catch(e){}if(tm!=='retro'||!un)tm='modern';r.dataset.tema=tm;if(tm==='retro')document.write('<link rel=\"stylesheet\" href=\"/css/retro.css\">')})();";

/* o: { titulo, descripcion, ruta, imagen, tipo, jsonld, cuerpo } → Response HTML */
export function pagina(request, o, status = 200) {
  const origin = new URL(request.url).origin;
  const abs = (u) => (/^https?:/i.test(u) ? u : origin + (u.startsWith("/") ? u : "/" + u));
  const img = abs(o.imagen || "/assets/og.png");
  const url = origin + o.ruta;
  const desc = String(o.descripcion || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const titulo = `${o.titulo} · Zoren's Place`;
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
${o.noindex ? '<meta name="robots" content="noindex">\n' : ""}
<link rel="alternate" type="application/rss+xml" title="Novedades de Zoren's Place" href="/novedades.xml">
<meta property="og:type" content="${o.tipo || "article"}">
<meta property="og:site_name" content="Zoren's Place">
<meta property="og:title" content="${esc(o.titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:locale" content="es_ES">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.titulo)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(img)}">
<link rel="apple-touch-icon" href="/assets/icon-180.png">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96.png">
<link rel="stylesheet" href="/css/theme.css">
<link rel="stylesheet" href="/css/cartoon.css">
<link rel="stylesheet" href="/css/pagina.css">
<script>${TEMA}</script>
${o.jsonld ? `<script type="application/ld+json">${json(o.jsonld)}</script>` : ""}
</head>
<body>
<main class="wrap" id="main">
<div class="top"><a class="back" href="${esc(o.volver || "/")}">${esc(o.volverTexto || "← Volver a Zoren's Place")}</a></div>
${o.cuerpo}
</main>
<script src="/js/visita.js" defer></script>
${o.lectura ? '<script src="/js/lectura.js" defer></script>' : ""}
</body>
</html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": status === 200 ? "public, max-age=60" : "no-store", "Content-Security-Policy": CSP, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" } });
}

export async function noEncontrada(request, env) {
  const r = await env.ASSETS.fetch(new URL("/404.html", request.url));
  return new Response(r.body, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
