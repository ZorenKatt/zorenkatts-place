// GET /ahora  →  qué está haciendo Zoren en este momento (se edita en el panel: Inicio > Ahora mismo).
import { ensureSchema } from "./_lib/admin.js";
import { fechaLarga } from "./_lib/datos.js";
import { pagina, esc } from "./_lib/pagina.js";

export async function onRequestGet({ request, env }) {
  let items = [], fecha = "";
  if (env.DB) {
    try {
      await ensureSchema(env);
      const { results } = await env.DB.prepare("SELECT clave, valor FROM ajustes WHERE clave IN ('ahora_items', 'ahora_fecha')").all();
      const set = Object.fromEntries(results.map((r) => [r.clave, r.valor]));
      fecha = /^\d{4}-\d{2}-\d{2}$/.test(set.ahora_fecha || "") ? set.ahora_fecha : "";
      for (const l of String(set.ahora_items || "").split(/\r?\n/)) {
        const k = l.indexOf("|"), t = (k > 0 ? l.slice(k + 1) : l).trim(), e = k > 0 ? l.slice(0, k).trim() : "";
        if (t) items.push({ e, t });
        if (items.length >= 20) break;
      }
    } catch (e) { items = []; }
  }
  const lista = items.length
    ? `<ul class="ahora">${items.map((i) => `<li>${i.e ? `<b>${esc(i.e)}</b>` : ""}<span>${esc(i.t)}</span></li>`).join("")}</ul>`
    : `<p class="texto">Todavía no he escrito nada aquí. Vuelve pronto.</p>`;
  const cuerpo = `<article class="pg"><span class="cat">Ahora mismo</span><h1>En qué ando</h1>${fecha ? `<p class="fecha">Actualizado el <time datetime="${fecha}">${esc(fechaLarga(fecha))}</time></p>` : ""}${lista}</article>`;
  return pagina(request, { titulo: "Ahora mismo", descripcion: items.length ? items.map((i) => (i.e ? i.e + ": " : "") + i.t).join(" · ") : "Lo que estoy haciendo en este momento.", ruta: "/ahora", cuerpo, tipo: "website", noindex: !items.length });
}
