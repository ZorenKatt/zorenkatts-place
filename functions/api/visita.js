// Visitas anónimas: POST /api/visita {r:"/ruta"}. Sin cookies ni IP guardada; respeta "No rastrear".
// Se cuenta una visita por página y un visitante único por día (huella que cambia a diario).
import { json, ipHash } from "../_lib/util.js";
import { ensureSchema } from "../_lib/admin.js";
import { hoy } from "../_lib/programar.js";
import { excedido } from "../_lib/limite.js";

const RUTAS = ["/", "/links", "/novedades", "/404"];

export async function onRequestPost({ request, env }) {
  if (!env.DB || request.headers.get("DNT") === "1") return new Response(null, { status: 204 });
  let r = "/";
  try { const b = await request.json(); r = String(b && b.r || "/").split(/[?#]/)[0].replace(/\.html$/, "").replace(/(.)\/$/, "$1") || "/"; } catch (e) { /* ruta por defecto */ }
  if (!RUTAS.includes(r)) r = "/otra";
  if (await excedido(request, env, "visita", 40, 60000)) return new Response(null, { status: 204 });
  try {
    await ensureSchema(env);
    const dia = await hoy(env);
    const data = new TextEncoder().encode(await ipHash(request, env) + "|" + dia + "|" + (request.headers.get("User-Agent") || ""));
    const u = [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].slice(0, 10).map((x) => x.toString(16).padStart(2, "0")).join("");
    const st = [
      env.DB.prepare("INSERT INTO visitas (dia, ruta, n) VALUES (?1, ?2, 1) ON CONFLICT(dia, ruta) DO UPDATE SET n = n + 1").bind(dia, r),
      env.DB.prepare("INSERT OR IGNORE INTO visitantes (dia, h) VALUES (?, ?)").bind(dia, u)
    ];
    if (Math.random() < 0.02) st.push(env.DB.prepare("DELETE FROM visitas WHERE dia < date(?, '-400 days')").bind(dia), env.DB.prepare("DELETE FROM visitantes WHERE dia < date(?, '-3 days')").bind(dia));
    await env.DB.batch(st);
  } catch (e) { /* las estadísticas nunca deben romper la página */ }
  return new Response(null, { status: 204 });
}
