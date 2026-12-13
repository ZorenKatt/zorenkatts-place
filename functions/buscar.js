// GET /buscar?q=texto  →  busca en novedades, proyectos, libros y avances publicados. Funciona sin JavaScript.
import { ensureSchema } from "./_lib/admin.js";
import { hoy, VISIBLE } from "./_lib/programar.js";
import { excedido } from "./_lib/limite.js";
import { pagina, esc } from "./_lib/pagina.js";

export async function onRequestGet({ request, env }) {
  const q = (new URL(request.url).searchParams.get("q") || "").replace(/\s+/g, " ").trim().slice(0, 60);
  const grupos = [];
  let limite = false;
  if (q.length >= 2 && env.DB) {
    if (await excedido(request, env, "buscar", 30, 60000)) limite = true;
    else {
      try {
        await ensureSchema(env);
        const dia = await hoy(env), like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
        const b = (sql) => env.DB.prepare(sql).bind(dia, like, like);
        const [nov, pro, lib, ava] = await env.DB.batch([
          b(`SELECT id, titulo, descripcion FROM novedades WHERE ${VISIBLE} AND (titulo LIKE ? ESCAPE '\\' OR descripcion LIKE ? ESCAPE '\\') ORDER BY fecha DESC LIMIT 10`),
          b(`SELECT id, slug, titulo, descripcion FROM proyectos WHERE ${VISIBLE} AND (titulo LIKE ? ESCAPE '\\' OR descripcion LIKE ? ESCAPE '\\') ORDER BY orden LIMIT 10`),
          b(`SELECT titulo, descripcion FROM libros WHERE ${VISIBLE} AND (titulo LIKE ? ESCAPE '\\' OR descripcion LIKE ? ESCAPE '\\') ORDER BY orden LIMIT 10`),
          b(`SELECT titulo, texto AS descripcion FROM avances WHERE ${VISIBLE} AND (titulo LIKE ? ESCAPE '\\' OR texto LIKE ? ESCAPE '\\') ORDER BY fecha DESC LIMIT 10`)
        ]);
        const g = (nombre, rows, href) => rows.length && grupos.push({ nombre, rows: rows.map((r) => ({ t: r.titulo || "(sin título)", d: r.descripcion, h: href(r) })) });
        g("Novedades", nov.results, (r) => "/novedad/" + r.id);
        g("Proyectos", pro.results, (r) => "/proyecto/" + encodeURIComponent(r.slug || r.id));
        g("Libros", lib.results, () => "/#libros");
        g("Avances", ava.results, () => "/#avances");
      } catch (e) { /* sin resultados */ }
    }
  }
  const resumen = (d) => esc(String(d || "").replace(/\s+/g, " ").slice(0, 140));
  const cuerpo = `<article class="pg"><span class="cat">Buscar</span><h1>Buscar en el sitio</h1>
<form class="busca" action="/buscar" method="get" role="search"><label class="sr" for="q">Texto a buscar</label><input id="q" name="q" type="search" value="${esc(q)}" maxlength="60" placeholder="Novedades, proyectos, libros…" autocomplete="off"><button class="back" type="submit">Buscar</button></form>
${limite ? `<p class="texto">Demasiadas búsquedas seguidas. Espera un minuto.</p>` : q.length < 2 ? "" : grupos.length ? grupos.map((x) => `<h2 class="gr">${x.nombre}</h2><ul class="res">${x.rows.map((r) => `<li><a href="${esc(r.h)}">${esc(r.t)}</a><span>${resumen(r.d)}</span></li>`).join("")}</ul>`).join("") : `<p class="texto">No encontré nada con «${esc(q)}».</p>`}
</article>`;
  return pagina(request, { titulo: q ? `Buscar: ${q}` : "Buscar", descripcion: "Busca en las novedades, proyectos y libros de Zoren's Place.", ruta: "/buscar", cuerpo, tipo: "website", noindex: true });
}
