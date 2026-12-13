// Publicación programada: un elemento con "publicar_en" no se muestra hasta esa fecha (huso del ajuste zona_horas).
export const VISIBLE = "publicado = 1 AND (publicar_en = '' OR publicar_en <= ?)";

export async function hoy(env) {
  let zona = 0;
  try {
    const r = await env.DB.prepare("SELECT valor FROM ajustes WHERE clave = 'zona_horas'").first();
    const n = Number(r && r.valor);
    if (Number.isFinite(n) && n >= -12 && n <= 14) zona = n;
  } catch (e) { /* sin ajuste: UTC */ }
  return new Date(Date.now() + zona * 3600 * 1000).toISOString().slice(0, 10);
}
