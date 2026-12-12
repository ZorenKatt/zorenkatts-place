// GET /go/<nombre>  →  redirige al enlace de la red con ese nombre (p. ej. /go/github).
// Los enlaces salen de la tabla "redes", así que se administran desde el panel.
import { ensureSchema } from "../_lib/admin.js";

const slug = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export async function onRequestGet({ request, env, params }) {
  const origin = new URL(request.url).origin;
  const want = slug(Array.isArray(params.name) ? params.name[0] : params.name);
  if (env.DB && want) {
    try {
      await ensureSchema(env);
      const { results } = await env.DB.prepare("SELECT nombre, url FROM redes WHERE publicado = 1 ORDER BY orden ASC, id ASC").all();
      const hit = (results || []).find((r) => slug(r.nombre) === want);
      if (hit) return Response.redirect(new URL(hit.url, origin).href, 302);
    } catch (e) { /* si falla, cae a la página de redes */ }
  }
  return Response.redirect(origin + "/links", 302);
}
