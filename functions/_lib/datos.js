// Utilidades compartidas por las funciones que leen el contenido.
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const text = (v) => (v == null ? "" : String(v));

/* Enlaces de un proyecto: una línea por enlace, "Texto | URL | icono (opcional)". */
export function parseLinks(raw) {
  const out = [];
  for (const line of text(raw).split(/\r?\n/)) {
    const [label, url, icon] = line.split("|").map((x) => x.trim());
    if (!label || !url || !/^(https?:\/\/[^\s]+|\/[^\s]*|#[^\s]*|mailto:[^\s]+)$/i.test(url)) continue;
    out.push({ label, url, icon: icon || "link" });
    if (out.length >= 6) break;
  }
  return out;
}
export const splitTags = (raw) => text(raw).split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12);

export function fechaLarga(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(f));
  return m ? `${+m[3]} de ${MESES[+m[2] - 1] || ""} de ${m[1]}` : "";
}
