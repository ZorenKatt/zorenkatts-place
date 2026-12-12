// Límite de frecuencia por visitante anónimo (hash de IP): permite como mucho `max` acciones cada `ventanaMs`.
import { ipHash } from "./util.js";

let listo = false;
export async function excedido(request, env, accion, max, ventanaMs) {
  if (!env.DB) return false;
  try {
    if (!listo) {
      await env.DB.batch([
        env.DB.prepare("CREATE TABLE IF NOT EXISTS limites (ip_hash TEXT NOT NULL, accion TEXT NOT NULL, t INTEGER NOT NULL)"),
        env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_limites ON limites (ip_hash, accion, t)")
      ]);
      listo = true;
    }
    const ip = await ipHash(request, env), ahora = Date.now();
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM limites WHERE ip_hash = ? AND accion = ? AND t > ?").bind(ip, accion, ahora - ventanaMs).first();
    if (r && r.n >= max) return true;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO limites (ip_hash, accion, t) VALUES (?, ?, ?)").bind(ip, accion, ahora),
      env.DB.prepare("DELETE FROM limites WHERE t < ?").bind(ahora - 3600 * 1000)
    ]);
  } catch (e) { /* si falla el límite, no se bloquea a nadie */ }
  return false;
}
