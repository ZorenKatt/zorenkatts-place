// Base D1 simulada con node:sqlite, para probar las funciones sin Cloudflare.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

export function crearEntorno() {
  const db = new DatabaseSync(":memory:");
  const stmt = (sql) => {
    let args = [];
    const o = {
      bind(...a) { args = a; return o; },
      run() { const r = db.prepare(sql).run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; },
      all() { return { results: db.prepare(sql).all(...args) }; },
      first() { return db.prepare(sql).get(...args) ?? null; },
      _x() { return /^\s*(SELECT|WITH)/i.test(sql) ? o.all() : o.run(); }
    };
    return o;
  };
  db.exec(readFileSync("schema.sql", "utf8"));
  const env = {
    DB: { prepare: stmt, async batch(l) { return l.map((s) => s._x()); } },
    ASSETS: { fetch: async () => new Response(readFileSync("public/data/content.js", "utf8")) },
    ADMIN_TOKEN: "token-de-prueba", HASH_SALT: "sal"
  };
  return { db, env };
}
