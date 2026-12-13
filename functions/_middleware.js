// En el HTML: hace absolutas las URLs de og:image (las redes sociales lo exigen) y, en la portada,
// añade los datos estructurados de libros y proyectos (cache de 5 minutos).
import { grafo } from "./_lib/estructurados.js";

export async function onRequest({ request, next, env, waitUntil }) {
  const res = await next();
  const type = res.headers.get("Content-Type") || "";
  if (!type.includes("text/html")) return res;
  const url = new URL(request.url), origin = url.origin;
  let rw = new HTMLRewriter()
    .on('meta[property="og:image"]', { element(el) { const c = el.getAttribute("content"); if (c && c.startsWith("/")) el.setAttribute("content", origin + c); } });

  if (url.pathname === "/" && request.method === "GET" && env.DB) {
    let ld = null;
    const cache = typeof caches !== "undefined" ? caches.default : null, key = new Request(origin + "/__vivo/ld.json");
    try {
      const hit = cache && await cache.match(key);
      if (hit) ld = await hit.json();
      else {
        ld = await grafo(env, origin);
        if (cache) { const put = cache.put(key, new Response(JSON.stringify(ld), { headers: { "Cache-Control": "public, max-age=300" } })); if (waitUntil) waitUntil(put); }
      }
    } catch (e) { ld = null; }
    if (ld) {
      const tag = '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>";
      rw = rw.on("head", { element(el) { el.append(tag, { html: true }); } });
    }
  }
  return rw.transform(res);
}
