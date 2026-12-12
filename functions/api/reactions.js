// Reacciones del buzón
//   GET  /api/reactions?ids=1,2,3&v=<visitante>  → { ok, r: { "1": { h, s, m } } }   (h = corazones, s = calaveras, m = la tuya)
//   POST /api/reactions { id, kind, voter }       → kind: "heart" | "skull" | "none"; devuelve los conteos de ese mensaje
// Cada visitante (identificador anónimo guardado en su navegador) tiene como máximo una reacción por mensaje:
// al elegir la otra se reemplaza la anterior. Necesita la tabla guestbook_reacts (schema.sql).
import { json } from "../_lib/util.js";
import { excedido } from "../_lib/limite.js";

const VOTER = /^[a-z0-9]{12,48}$/;
const KINDS = ["heart", "skull"];

async function counts(env, ids) {
  const out = {};
  ids.forEach((i) => { out[i] = { h: 0, s: 0, m: "" }; });
  if (!ids.length) return out;
  const q = ids.map(() => "?").join(",");
  const { results } = await env.DB
    .prepare(`SELECT message_id AS id, kind, COUNT(*) AS n FROM guestbook_reacts WHERE message_id IN (${q}) GROUP BY message_id, kind`)
    .bind(...ids).all();
  results.forEach((r) => { if (out[r.id]) out[r.id][r.kind === "heart" ? "h" : "s"] = r.n; });
  return out;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "no-db" }, 503);
  const url = new URL(request.url);
  const ids = [...new Set((url.searchParams.get("ids") || "").split(",").map((x) => parseInt(x, 10)).filter((n) => n > 0))].slice(0, 100);
  const v = url.searchParams.get("v") || "";
  try {
    const r = await counts(env, ids);
    if (VOTER.test(v) && ids.length) {
      const q = ids.map(() => "?").join(",");
      const { results } = await env.DB
        .prepare(`SELECT message_id AS id, kind FROM guestbook_reacts WHERE voter = ? AND message_id IN (${q})`)
        .bind(v, ...ids).all();
      results.forEach((x) => { if (r[x.id]) r[x.id].m = x.kind; });
    }
    return json({ ok: true, r });
  } catch (e) {
    return json({ ok: false, error: "db" }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "no-db" }, 503);
  if (await excedido(request, env, "reaccion", 30, 60000)) return json({ ok: false, error: "slow-down" }, 429);
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: "bad-json" }, 400); }
  const id = parseInt(b.id, 10), voter = String(b.voter || ""), kind = String(b.kind || "");
  if (!(id > 0) || !VOTER.test(voter) || (kind !== "none" && !KINDS.includes(kind))) return json({ ok: false, error: "bad-input" }, 400);
  try {
    const ok = await env.DB.prepare("SELECT 1 AS x FROM guestbook WHERE id = ? AND approved = 1").bind(id).first();
    if (!ok) return json({ ok: false, error: "not-found" }, 404);
    if (kind === "none") {
      await env.DB.prepare("DELETE FROM guestbook_reacts WHERE message_id = ? AND voter = ?").bind(id, voter).run();
    } else {
      await env.DB
        .prepare("INSERT INTO guestbook_reacts (message_id, voter, kind, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(message_id, voter) DO UPDATE SET kind = excluded.kind, created_at = excluded.created_at")
        .bind(id, voter, kind, Date.now()).run();
    }
    const c = (await counts(env, [id]))[id];
    c.m = kind === "none" ? "" : kind;
    return json({ ok: true, r: c });
  } catch (e) {
    return json({ ok: false, error: "db" }, 500);
  }
}
