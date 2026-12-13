// API del panel /admin: leer y editar el contenido vivo (novedades, avances, galería, libros, proyectos, redes, versiones, ruta, ajustes).
//   GET  /api/admin/data?t=resumen|ajustes|<tabla>
//   POST /api/admin/data  {t, op, ...}
//        op: save {row} · delete {id} · reorder {ids} · publish {ids, value} · import {rows} · settings {values}
//   GET  ?t=papelera  ·  POST {t:"papelera", op: restore|delete|empty, id}   (lo borrado se conserva 30 días)
//   GET  ?t=estadisticas  (visitas anónimas)  ·  GET ?t=respaldos  ·  POST {t:"respaldos", op: crear|restaurar|borrar, clave}  (copias en R2)
//   GET  ?t=export   →  respaldo completo (JSON)      POST {t:"respaldo", op:"restore", backup, confirmar:true}  →  restaurarlo
import { json } from "../../_lib/util.js";
import { hoy } from "../../_lib/programar.js";
import { guard, ensureSchema, TABLES, SETTINGS, coerce, purge } from "../../_lib/admin.js";
import { clean } from "../../_lib/util.js";
import { exportar, restaurar, listarR2, guardarR2, respaldoAutomatico, claveValida } from "../../_lib/respaldo.js";

export async function onRequestGet({ request, env, waitUntil }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  await ensureSchema(env);
  const t = new URL(request.url).searchParams.get("t") || "resumen";

  if (t === "export") return json(await exportar(env), 200, { "Content-Disposition": 'attachment; filename="respaldo.json"' });

  if (t === "estadisticas") {
    const q = (sql, ...a) => env.DB.prepare(sql).bind(...a);
    const r = await env.DB.batch([
      q("SELECT v.dia AS dia, SUM(v.n) AS vistas FROM visitas v WHERE v.dia >= date(?, '-29 days') GROUP BY v.dia", await hoy(env)),
      q("SELECT dia, COUNT(*) AS unicos FROM visitantes GROUP BY dia"),
      q("SELECT ruta, SUM(n) AS n FROM visitas WHERE dia >= date(?, '-29 days') GROUP BY ruta ORDER BY n DESC LIMIT 8", await hoy(env)),
      q("SELECT COALESCE(SUM(n),0) AS n FROM visitas"),
      q("SELECT key, value FROM counters"),
      q("SELECT COALESCE(SUM(CASE WHEN approved = 1 THEN 1 ELSE 0 END),0) AS ok, COUNT(*) AS todos FROM guestbook")
    ]).catch(() => null);
    if (!r) return json({ ok: true, dias: [], top: [], total: 0, caricias: 0, hoy: await hoy(env) });
    const vistas = Object.fromEntries(r[0].results.map((x) => [x.dia, x.vistas])), unicos = Object.fromEntries(r[1].results.map((x) => [x.dia, x.unicos]));
    const fin = new Date((await hoy(env)) + "T00:00:00Z"), dias = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(fin.getTime() - i * 86400000).toISOString().slice(0, 10); dias.push({ d, v: vistas[d] || 0, u: unicos[d] || 0 }); }
    const c = Object.fromEntries(r[4].results.map((x) => [x.key, x.value]));
    return json({ ok: true, dias, top: r[2].results, total: r[3].results[0].n, v30: Object.values(vistas).reduce((a, b) => a + b, 0), caricias: c.pets || 0, mensajes: r[5].results[0], hoy: dias[13].d });
  }
  if (t === "respaldos") return json({ ok: true, r2: !!env.MEDIA, items: await listarR2(env) });
  if (t === "respaldo_bajar") {
    const k = new URL(request.url).searchParams.get("clave");
    const o = claveValida(k) && env.MEDIA ? await env.MEDIA.get(k) : null;
    return o ? new Response(o.body, { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${k.slice(10)}"`, "Cache-Control": "no-store" } }) : json({ ok: false, error: "not-found" }, 404);
  }

  if (t === "resumen") {
    if (env.MEDIA && waitUntil) waitUntil(respaldoAutomatico(env).catch(() => null));
    const names = Object.keys(TABLES);
    const counts = await env.DB.batch([
      ...names.map((n) => env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(publicado),0) AS p FROM ${n}`)),
      env.DB.prepare("SELECT COUNT(*) AS n FROM guestbook WHERE approved = 0"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM guestbook WHERE approved = 1"),
      env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(tam),0) AS bytes FROM archivos"),
      env.DB.prepare("SELECT clave, valor FROM ajustes")
    ]);
    const out = { ok: true, tablas: {}, almacen: env.MEDIA ? "r2" : "d1" };
    names.forEach((n, i) => { out.tablas[n] = { total: counts[i].results[0].n, publicados: counts[i].results[0].p }; });
    const k = names.length;
    out.buzon = { pendientes: counts[k].results[0].n, publicados: counts[k + 1].results[0].n };
    out.archivos = { total: counts[k + 2].results[0].n, bytes: counts[k + 2].results[0].bytes };
    out.ajustes = Object.fromEntries(counts[k + 3].results.map((r) => [r.clave, r.valor]));
    return json(out);
  }
  if (t === "ajustes") {
    const { results } = await env.DB.prepare("SELECT clave, valor FROM ajustes").all();
    return json({ ok: true, values: Object.fromEntries(results.map((r) => [r.clave, r.valor])) });
  }
  if (t === "papelera") {
    const { results } = await env.DB.prepare("SELECT id, tabla, fila, borrado FROM papelera ORDER BY borrado DESC LIMIT 200").all();
    return json({ ok: true, items: results.map((r) => ({ id: r.id, tabla: r.tabla, borrado: r.borrado, fila: JSON.parse(r.fila) })) });
  }
  const def = TABLES[t];
  if (!def) return json({ ok: false, error: "bad-table" }, 400);
  const { results } = await env.DB.prepare(`SELECT * FROM ${t} ORDER BY ${def.order} LIMIT 500`).all();
  return json({ ok: true, items: results });
}

function slugify(t) {
  const s = String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return s || "proyecto";
}
/* Identificador legible y único para un proyecto nuevo (se usa en los enlaces ?p=...). */
async function uniqueSlug(env, titulo) {
  const base = slugify(titulo);
  let slug = base, n = 1;
  while (n < 50 && (await env.DB.prepare("SELECT 1 FROM proyectos WHERE slug = ?").bind(slug).first())) slug = base + "-" + (++n);
  return slug;
}

function build(def, row, partial) {
  const cols = [], vals = [];
  for (const [k, d] of Object.entries(def.f)) {
    if (!(k in row)) { if (partial || d.t === "bool") continue; }   // sin 'publicado' en un alta: queda publicado (valor por defecto)
    const v = coerce(d, row[k]);
    if (v === null && (k === "orden" || !partial)) continue;   // vacío: que mande el valor por defecto de la tabla
    if (v === undefined) { if (d.req || (k in row && row[k] !== "" && row[k] != null)) return { error: "bad-" + k }; continue; }
    cols.push(k); vals.push(v);
  }
  return { cols, vals };
}

export async function onRequestPost({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  await ensureSchema(env);
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: "bad-json" }, 400); }
  const t = b.t, op = b.op;

  if (t === "ajustes" && op === "settings") {
    const stmts = [];
    for (const [k, v] of Object.entries(b.values || {})) {
      if (!(k in SETTINGS)) continue;
      const s = clean(v, SETTINGS[k]);
      stmts.push(s ? env.DB.prepare("INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor").bind(k, s)
                   : env.DB.prepare("DELETE FROM ajustes WHERE clave = ?").bind(k));
    }
    if (stmts.length) await env.DB.batch(stmts);
    await purge(request);
    return json({ ok: true });
  }

  if (t === "respaldo" && op === "restore") {
    const r = await restaurar(env, request, b);
    return r.error ? json({ ok: false, error: r.error }, r.status || 400) : json(r);
  }

  if (t === "respaldos") {
    if (!env.MEDIA) return json({ ok: false, error: "no-r2" }, 400);
    if (op === "crear") return json({ ok: true, clave: await guardarR2(env, "manual") });
    if (!claveValida(b.clave)) return json({ ok: false, error: "bad-id" }, 400);
    if (op === "borrar") { await env.MEDIA.delete(b.clave); return json({ ok: true }); }
    if (op === "restaurar") {
      const o = await env.MEDIA.get(b.clave);
      if (!o) return json({ ok: false, error: "not-found" }, 404);
      let backup; try { backup = await o.json(); } catch (e) { return json({ ok: false, error: "bad-backup" }, 400); }
      await guardarR2(env, "antes-de-restaurar");
      const r = await restaurar(env, request, { backup, confirmar: b.confirmar === true });
      return r.error ? json({ ok: false, error: r.error }, r.status || 400) : json(r);
    }
    return json({ ok: false, error: "bad-op" }, 400);
  }

  if (t === "papelera") {
    const id = Number(b.id);
    if (op === "empty") { await env.DB.prepare("DELETE FROM papelera").run(); return json({ ok: true }); }
    if (!Number.isInteger(id)) return json({ ok: false, error: "bad-id" }, 400);
    if (op === "delete") { await env.DB.prepare("DELETE FROM papelera WHERE id = ?").bind(id).run(); return json({ ok: true }); }
    if (op === "restore") {
      const it = await env.DB.prepare("SELECT tabla, fila FROM papelera WHERE id = ?").bind(id).first();
      if (!it || !TABLES[it.tabla]) return json({ ok: false, error: "not-found" }, 404);
      const fila = JSON.parse(it.fila), libre = !(await env.DB.prepare(`SELECT 1 FROM ${it.tabla} WHERE id = ?`).bind(fila.id).first());
      const cols = Object.keys(fila).filter((c) => (c !== "id" || libre) && (c === "id" || c in TABLES[it.tabla].f));
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO ${it.tabla} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...cols.map((c) => fila[c])),
        env.DB.prepare("DELETE FROM papelera WHERE id = ?").bind(id)
      ]);
      await purge(request);
      return json({ ok: true, tabla: it.tabla });
    }
    return json({ ok: false, error: "bad-op" }, 400);
  }

  const def = TABLES[t];
  if (!def) return json({ ok: false, error: "bad-table" }, 400);

  if (op === "save") {
    const row = b.row || {};
    const id = row.id == null ? null : Number(row.id);
    if (id != null && !Number.isInteger(id)) return json({ ok: false, error: "bad-id" }, 400);
    const r = build(def, row, id != null);
    if (r.error) return json({ ok: false, error: r.error }, 400);
    if (id == null) {
      if (t === "proyectos") {
        const ti = r.cols.indexOf("titulo"), si = r.cols.indexOf("slug");
        const slug = await uniqueSlug(env, ti >= 0 ? r.vals[ti] : "");
        if (si >= 0) { if (!r.vals[si]) r.vals[si] = slug; } else { r.cols.push("slug"); r.vals.push(slug); }
      }
      const q = `INSERT INTO ${t} (${r.cols.join(",")}) VALUES (${r.cols.map(() => "?").join(",")})`;
      const res = await env.DB.prepare(q).bind(...r.vals).run();
      await purge(request);
      return json({ ok: true, id: res.meta.last_row_id });
    }
    if (r.cols.length) await env.DB.prepare(`UPDATE ${t} SET ${r.cols.map((c) => c + " = ?").join(", ")} WHERE id = ?`).bind(...r.vals, id).run();
    await purge(request);
    return json({ ok: true, id });
  }

  if (op === "delete") {
    const id = Number(b.id);
    if (!Number.isInteger(id)) return json({ ok: false, error: "bad-id" }, 400);
    // Antes de borrar se guarda una copia en la papelera (30 días) para poder deshacer.
    const fila = await env.DB.prepare(`SELECT * FROM ${t} WHERE id = ?`).bind(id).first();
    const pasos = [env.DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(id), env.DB.prepare("DELETE FROM papelera WHERE borrado < ?").bind(Date.now() - 30 * 86400000)];
    if (fila) pasos.unshift(env.DB.prepare("INSERT INTO papelera (tabla, fila, borrado) VALUES (?, ?, ?)").bind(t, JSON.stringify(fila), Date.now()));
    const res = await env.DB.batch(pasos);
    await purge(request);
    return json({ ok: true, papelera: fila ? res[0].meta.last_row_id : null });
  }

  if (op === "reorder" && def.f.orden) {
    const ids = (b.ids || []).map(Number).filter(Number.isInteger).slice(0, 500);
    await env.DB.batch(ids.map((id, i) => env.DB.prepare(`UPDATE ${t} SET orden = ? WHERE id = ?`).bind(i * 10, id)));
    await purge(request);
    return json({ ok: true });
  }

  if (op === "publish") {
    const ids = (b.ids || []).map(Number).filter(Number.isInteger).slice(0, 500);
    const v = b.value ? 1 : 0;
    await env.DB.batch(ids.map((id) => env.DB.prepare(`UPDATE ${t} SET publicado = ? WHERE id = ?`).bind(v, id)));
    await purge(request);
    return json({ ok: true });
  }

  if (op === "import") {
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 400) : [];
    const stmts = [];
    for (const row of rows) {
      const r = build(def, row, false);
      if (r.error) continue;
      stmts.push(env.DB.prepare(`INSERT INTO ${t} (${r.cols.join(",")}) VALUES (${r.cols.map(() => "?").join(",")})`).bind(...r.vals));
    }
    for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
    await purge(request);
    return json({ ok: true, imported: stmts.length });
  }

  return json({ ok: false, error: "bad-op" }, 400);
}
