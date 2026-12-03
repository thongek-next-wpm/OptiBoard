import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { AppError } from '../../middleware/errorHandler.js';

const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+\.bak$/;
const MAX_AUTO_BACKUPS = 14;

export function getBackupDir() {
  const dir = path.resolve(process.cwd(), process.env.BACKUP_DIR || './backups');
  if (!fsSync.existsSync(dir)) {
    fsSync.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

const restorePayloadSchema = z.object({
  version: z.string(),
  createdAt: z.string().optional(),
  note: z.string().optional(),
  tables: z.object({
    departments: z.array(z.record(z.any())),
    users: z.array(z.record(z.any())).min(1),
    kpis: z.array(z.record(z.any())),
    kpi_targets: z.array(z.record(z.any())),
    kpi_actuals: z.array(z.record(z.any())),
    kpi_action_plans: z.array(z.record(z.any())),
    audit_logs: z.array(z.record(z.any())).optional().default([]),
  }),
});

export async function buildBackupSnapshot(note = '') {
  const [departments, users, kpis, targets, actuals, actionPlans, auditLogs] = await Promise.all([
    query('SELECT * FROM departments ORDER BY created_at ASC'),
    query('SELECT * FROM users ORDER BY created_at ASC'),
    query('SELECT * FROM kpis ORDER BY created_at ASC'),
    query('SELECT * FROM kpi_targets ORDER BY created_at ASC'),
    query('SELECT * FROM kpi_actuals ORDER BY recorded_at ASC'),
    query('SELECT * FROM kpi_action_plans ORDER BY created_at ASC'),
    query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500'),
  ]);

  return {
    version: '1.0',
    createdAt: new Date().toISOString(),
    note,
    counts: {
      departments: departments.rows.length,
      users: users.rows.length,
      kpis: kpis.rows.length,
      kpiTargets: targets.rows.length,
      kpiActuals: actuals.rows.length,
      actionPlans: actionPlans.rows.length,
      auditLogs: auditLogs.rows.length,
    },
    tables: {
      departments: departments.rows,
      users: users.rows,
      kpis: kpis.rows,
      kpi_targets: targets.rows,
      kpi_actuals: actuals.rows,
      kpi_action_plans: actionPlans.rows,
      audit_logs: auditLogs.rows,
    },
  };
}

export async function createBackupFile({ prefix = 'manual', note = '' } = {}) {
  const snapshot = await buildBackupSnapshot(note);
  const stamp = snapshot.createdAt.replace(/[:.]/g, '-');
  const filename = `${prefix}-${stamp}.bak`;
  const filePath = path.join(getBackupDir(), filename);
  const jsonStr = JSON.stringify(snapshot, null, 2);

  await fs.writeFile(filePath, jsonStr, 'utf-8');
  const stat = await fs.stat(filePath);

  return {
    filename,
    sizeBytes: stat.size,
    createdAt: snapshot.createdAt,
    type: prefix === 'auto' ? 'auto' : 'manual',
    note: snapshot.note || '',
    counts: snapshot.counts,
  };
}

export async function listBackupFiles() {
  const dir = getBackupDir();
  const entries = await fs.readdir(dir);
  const bakFiles = entries.filter((f) => SAFE_FILENAME_RE.test(f));

  const items = [];
  for (const filename of bakFiles) {
    try {
      const fullPath = path.join(dir, filename);
      const [stat, raw] = await Promise.all([fs.stat(fullPath), fs.readFile(fullPath, 'utf-8')]);
      const parsed = JSON.parse(raw);
      items.push({
        filename,
        sizeBytes: stat.size,
        createdAt: parsed.createdAt || stat.mtime.toISOString(),
        type: filename.startsWith('auto-') ? 'auto' : 'manual',
        note: parsed.note || '',
        counts: parsed.counts || {},
      });
    } catch {
      // Skip unreadable/corrupted file
    }
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return items;
}

export async function readBackupFile(filename) {
  if (!SAFE_FILENAME_RE.test(filename)) {
    throw new AppError(400, 'ชื่อไฟล์สำรองข้อมูลไม่ถูกต้อง');
  }
  const fullPath = path.join(getBackupDir(), filename);
  if (!fsSync.existsSync(fullPath)) {
    throw new AppError(404, 'ไม่พบไฟล์สำรองข้อมูลที่ระบุ');
  }
  const raw = await fs.readFile(fullPath, 'utf-8');
  return JSON.parse(raw);
}

export async function deleteBackupFile(filename) {
  if (!SAFE_FILENAME_RE.test(filename)) {
    throw new AppError(400, 'ชื่อไฟล์สำรองข้อมูลไม่ถูกต้อง');
  }
  const fullPath = path.join(getBackupDir(), filename);
  if (!fsSync.existsSync(fullPath)) {
    throw new AppError(404, 'ไม่พบไฟล์สำรองข้อมูลที่ระบุ');
  }
  await fs.unlink(fullPath);
}

export async function restoreFromSnapshot(rawSnapshot, actorUserId = null) {
  const snapshot = restorePayloadSchema.parse(rawSnapshot);
  const { tables } = snapshot;

  const hasAdmin = tables.users.some(
    (u) => u.role === 'admin' && (u.is_active === true || u.is_active === 1)
  );
  if (!hasAdmin) {
    throw new AppError(400, 'ไฟล์สำรองต้องมีบัญชีผู้ดูแลระบบ (admin) ที่เปิดใช้งานอย่างน้อย 1 บัญชี');
  }

  // Clear existing data in child-to-parent order
  await query('DELETE FROM kpi_action_plans');
  await query('DELETE FROM kpi_actuals');
  await query('DELETE FROM kpi_targets');
  await query('DELETE FROM kpis');
  await query('DELETE FROM audit_logs');
  await query('DELETE FROM users');
  await query('DELETE FROM departments');

  // 1. Insert departments without parent_id first, then link parent_id
  for (const d of tables.departments) {
    await query(
      `INSERT INTO departments (id, code, name, parent_id, created_at, updated_at)
       VALUES ($1, $2, $3, NULL, $4, $5)`,
      [d.id, d.code, d.name, d.created_at || new Date().toISOString(), d.updated_at || new Date().toISOString()]
    );
  }
  for (const d of tables.departments) {
    if (d.parent_id) {
      await query('UPDATE departments SET parent_id = $1 WHERE id = $2', [d.parent_id, d.id]);
    }
  }

  // 2. Insert users
  for (const u of tables.users) {
    await query(
      `INSERT INTO users (id, username, password_hash, full_name, role, department_id, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        u.id,
        u.username,
        u.password_hash,
        u.full_name,
        u.role,
        u.department_id ?? null,
        Boolean(u.is_active),
        u.created_at || new Date().toISOString(),
        u.updated_at || new Date().toISOString(),
      ]
    );
  }

  // 3. Insert KPIs without parent_kpi_id first, then link parent_kpi_id
  for (const k of tables.kpis) {
    await query(
      `INSERT INTO kpis (
         id, code, name, description, unit, direction, frequency,
         weight, green_threshold, amber_threshold, department_id, owner_id,
         parent_kpi_id, is_active, created_at, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NULL, $13, $14, $15)`,
      [
        k.id,
        k.code,
        k.name,
        k.description ?? null,
        k.unit,
        k.direction,
        k.frequency,
        Number(k.weight),
        Number(k.green_threshold),
        Number(k.amber_threshold),
        k.department_id ?? null,
        k.owner_id ?? null,
        k.is_active === undefined ? true : Boolean(k.is_active),
        k.created_at || new Date().toISOString(),
        k.updated_at || new Date().toISOString(),
      ]
    );
  }
  for (const k of tables.kpis) {
    if (k.parent_kpi_id) {
      await query('UPDATE kpis SET parent_kpi_id = $1 WHERE id = $2', [k.parent_kpi_id, k.id]);
    }
  }

  // 4. Insert targets, actuals, action plans, and historical audit logs
  for (const t of tables.kpi_targets) {
    await query(
      `INSERT INTO kpi_targets (id, kpi_id, period_key, target_value, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        t.id,
        t.kpi_id,
        t.period_key,
        Number(t.target_value),
        t.created_by ?? null,
        t.created_at || new Date().toISOString(),
        t.updated_at || new Date().toISOString(),
      ]
    );
  }

  for (const a of tables.kpi_actuals) {
    await query(
      `INSERT INTO kpi_actuals (id, kpi_id, period_key, actual_value, source, note, recorded_at, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        a.id,
        a.kpi_id,
        a.period_key,
        Number(a.actual_value),
        a.source || 'manual',
        a.note ?? null,
        a.recorded_at || new Date().toISOString(),
        a.created_by ?? null,
        a.created_at || new Date().toISOString(),
      ]
    );
  }

  for (const ap of tables.kpi_action_plans) {
    await query(
      `INSERT INTO kpi_action_plans (id, kpi_id, period_key, title, root_cause, action_plan, status, owner_id, due_date, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        ap.id,
        ap.kpi_id,
        ap.period_key,
        ap.title,
        ap.root_cause ?? null,
        ap.action_plan,
        ap.status || 'open',
        ap.owner_id ?? null,
        ap.due_date ?? null,
        ap.created_at || new Date().toISOString(),
        ap.updated_at || new Date().toISOString(),
      ]
    );
  }

  for (const l of tables.audit_logs) {
    const payloadStr =
      typeof l.payload === 'string' ? l.payload : JSON.stringify(l.payload ?? {});
    await query(
      `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, payload, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        l.id,
        l.user_id ?? null,
        l.action,
        l.entity_type,
        l.entity_id ?? null,
        payloadStr,
        l.created_at || new Date().toISOString(),
      ]
    );
  }

  await query(
    `INSERT INTO audit_logs (user_id, action, entity_type, payload)
     VALUES ($1, 'RESTORE_BACKUP', 'system', $2)`,
    [
      actorUserId,
      JSON.stringify({
        snapshotCreatedAt: snapshot.createdAt || '',
        kpis: tables.kpis.length,
        users: tables.users.length,
      }),
    ]
  );

  return {
    restoredCounts: {
      departments: tables.departments.length,
      users: tables.users.length,
      kpis: tables.kpis.length,
      kpiTargets: tables.kpi_targets.length,
      kpiActuals: tables.kpi_actuals.length,
      actionPlans: tables.kpi_action_plans.length,
    },
  };
}

export async function ensureDailyAutoBackup() {
  const todayPrefix = `auto-${new Date().toISOString().slice(0, 10)}`;
  const all = await listBackupFiles();
  const hasToday = all.some((b) => b.filename.startsWith(todayPrefix));

  if (!hasToday) {
    await createBackupFile({ prefix: 'auto', note: 'สำรองข้อมูลอัตโนมัติประจำวัน' });
  }

  // Prune old auto backups beyond MAX_AUTO_BACKUPS
  const updated = await listBackupFiles();
  const autoBackups = updated.filter((b) => b.type === 'auto');
  if (autoBackups.length > MAX_AUTO_BACKUPS) {
    for (const old of autoBackups.slice(MAX_AUTO_BACKUPS)) {
      await deleteBackupFile(old.filename).catch(() => {});
    }
  }
}
