import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pgPool = null;
let sqliteDb = null;

function initSqlite() {
  if (sqliteDb) return sqliteDb;

  const dbPath = path.resolve(process.cwd(), env.SQLITE_PATH);
  sqliteDb = new DatabaseSync(dbPath);
  const schemaSql = fs.readFileSync(path.join(__dirname, '../db/schema.sqlite.sql'), 'utf-8');
  sqliteDb.exec(schemaSql);

  // Auto-seed if users table is empty
  const countRow = sqliteDb.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (countRow.count === 0) {
    const seedSql = fs.readFileSync(path.join(__dirname, '../db/seed.sql'), 'utf-8');
    sqliteDb.exec(seedSql);

    // Add a dedicated admin user as well (password: Password123!)
    const adminHash = bcrypt.hashSync('Password123!', 10);
    sqliteDb
      .prepare(
        `INSERT OR IGNORE INTO users (id, username, password_hash, full_name, role, department_id)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa0',
        'admin',
        adminHash,
        'ผู้ดูแลระบบหลัก',
        'admin',
        '55555555-5555-5555-5555-555555555555'
      );
    console.log(`SQLite initialized & seeded at ${dbPath}`);
  }

  return sqliteDb;
}

function adaptSqlForSqlite(text, params = []) {
  const boundValues = [];
  let sql = text
    .replace(/::float/gi, '')
    .replace(/::int/gi, '')
    .replace(/\bNOW\(\)/gi, "datetime('now')")
    .replace(/\bTRUE\b/gi, '1')
    .replace(/\bFALSE\b/gi, '0');

  sql = sql.replace(/\$(\d+)/g, (_match, idxStr) => {
    const idx = Number(idxStr) - 1;
    let val = params[idx];
    if (typeof val === 'boolean') val = val ? 1 : 0;
    boundValues.push(val ?? null);
    return '?';
  });

  return { sql, boundValues };
}

export const pool = {
  async end() {
    if (pgPool) await pgPool.end();
    if (sqliteDb) sqliteDb.close();
  },
};

export async function query(text, params = []) {
  if (env.DB_CLIENT === 'postgres') {
    if (!pgPool) {
      pgPool = new Pool({
        connectionString: env.DATABASE_URL,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      });
      pgPool.on('error', (err) => {
        console.error('Unexpected PostgreSQL pool error:', err);
      });
    }
    return pgPool.query(text, params);
  }

  const db = initSqlite();
  const { sql, boundValues } = adaptSqlForSqlite(text, params);
  const stmt = db.prepare(sql);
  const upper = sql.trimStart().toUpperCase();

  if (upper.startsWith('SELECT') || /\bRETURNING\b/i.test(sql)) {
    const rows = stmt.all(...boundValues);
    return { rows, rowCount: rows.length };
  }

  const info = stmt.run(...boundValues);
  return { rows: [], rowCount: info.changes };
}
