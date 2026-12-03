import os from 'node:os';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { env } from '../../config/env.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import {
  createBackupFile,
  deleteBackupFile,
  listBackupFiles,
  readBackupFile,
  restoreFromSnapshot,
} from './backup.service.js';

export const adminRouter = Router();

const createUserSchema = z.object({
  username: z.string().trim().min(2).max(100),
  password: z.string().min(8),
  fullName: z.string().trim().min(2).max(120),
  role: z.enum(['admin', 'executive', 'manager', 'analyst']),
  departmentId: z.string().min(1).nullable().optional(),
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  role: z.enum(['admin', 'executive', 'manager', 'analyst']).optional(),
  departmentId: z.string().min(1).nullable().optional(),
  isActive: z.boolean().optional(),
});

const resetPasswordSchema = z.object({
  newPassword: z.string().min(8),
});

adminRouter.use(authenticate);
adminRouter.use(requireRole('admin', 'executive'));

function getServerNetworkIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(`${net.address} (${name})`);
      }
    }
  }
  return ips.length > 0 ? ips : ['127.0.0.1 (เฉพาะในเครื่อง)'];
}

// 1. System Status, Server Location & Database Summary
adminRouter.get('/system-status', async (_req, res, next) => {
  try {
    const dbStats = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM users) AS "totalUsers",
        (SELECT COUNT(*)::int FROM users WHERE is_active = TRUE) AS "activeUsers",
        (SELECT COUNT(*)::int FROM departments) AS "totalDepartments",
        (SELECT COUNT(*)::int FROM kpis WHERE is_active = TRUE) AS "activeKpis",
        (SELECT COUNT(*)::int FROM kpi_actuals) AS "totalActualRecords",
        (SELECT COUNT(*)::int FROM kpi_action_plans WHERE status != 'resolved') AS "openActionPlans"
    `);

    res.json({
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      dbEngine: env.DB_CLIENT,
      database: 'connected',
      checkedAt: new Date().toISOString(),
      serverMachine: {
        hostname: os.hostname(),
        osPlatform: `${os.type()} ${os.release()} (${os.arch()})`,
        lanIps: getServerNetworkIps(),
        workingDir: process.cwd(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Bangkok',
      },
      stats: dbStats.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/devices', async (_req, res, next) => {
  try {
    const result = await query(`
      SELECT
        ds.id,
        ds.user_id AS "userId",
        u.username,
        u.full_name AS "fullName",
        u.role,
        d.name AS "departmentName",
        ds.ip_address AS "ipAddress",
        ds.device_info AS "deviceInfo",
        ds.timezone,
        ds.latitude::float AS latitude,
        ds.longitude::float AS longitude,
        ds.accuracy_meters::float AS "accuracyMeters",
        ds.location_note AS "locationNote",
        ds.last_seen_at AS "lastSeenAt"
      FROM device_sessions ds
      JOIN users u ON u.id = ds.user_id
      LEFT JOIN departments d ON d.id = u.department_id
      ORDER BY ds.last_seen_at DESC
    `);

    const nowMs = Date.now();
    const devices = result.rows.map((row) => {
      const rawTime = String(row.lastSeenAt || '');
      const isoTime = rawTime.includes('T') ? rawTime : rawTime.replace(' ', 'T') + 'Z';
      const seenMs = new Date(isoTime).getTime();
      const isOnline = !Number.isNaN(seenMs) && nowMs - seenMs <= 30000;
      return {
        ...row,
        lastSeenAt: isoTime,
        isOnline,
      };
    });

    res.json({ devices });
  } catch (err) {
    next(err);
  }
});

// 2. User Management
adminRouter.get('/users', async (req, res, next) => {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role : null;
    const params = [];
    let whereClause = '';

    if (role) {
      params.push(role);
      whereClause = 'WHERE u.role = $1';
    }

    const result = await query(
      `SELECT u.id, u.username, u.full_name AS "fullName", u.role,
              u.department_id AS "departmentId", d.name AS "departmentName",
              u.is_active AS "isActive", u.created_at AS "createdAt"
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       ${whereClause}
       ORDER BY u.created_at DESC`,
      params
    );

    res.json({ users: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/users', requireRole('admin'), async (req, res, next) => {
  try {
    const body = createUserSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(body.password, 10);

    const existing = await query(
      `SELECT id FROM users WHERE LOWER(username) = LOWER($1)`,
      [body.username]
    );
    if (existing.rowCount > 0) {
      throw new AppError(409, 'Username or Employee ID already exists');
    }

    const result = await query(
      `INSERT INTO users (username, password_hash, full_name, role, department_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username, full_name AS "fullName", role, department_id AS "departmentId", is_active AS "isActive"`,
      [body.username, passwordHash, body.fullName, body.role, body.departmentId ?? null]
    );

    const user = result.rows[0];
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'ADMIN_CREATE_USER', 'user', $2, $3)`,
      [req.user.id, user.id, JSON.stringify({ username: user.username, role: user.role })]
    );

    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = updateUserSchema.parse(req.body);

    const fields = [];
    const values = [];

    if (body.fullName !== undefined) {
      values.push(body.fullName);
      fields.push(`full_name = $${values.length}`);
    }
    if (body.role !== undefined) {
      values.push(body.role);
      fields.push(`role = $${values.length}`);
    }
    if (body.departmentId !== undefined) {
      values.push(body.departmentId);
      fields.push(`department_id = $${values.length}`);
    }
    if (body.isActive !== undefined) {
      values.push(body.isActive);
      fields.push(`is_active = $${values.length}`);
    }

    if (fields.length === 0) {
      throw new AppError(400, 'No fields provided to update');
    }

    values.push(id);
    const result = await query(
      `UPDATE users
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING id, username, full_name AS "fullName", role, department_id AS "departmentId", is_active AS "isActive"`,
      values
    );

    if (result.rowCount === 0) {
      throw new AppError(404, 'User not found');
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'ADMIN_UPDATE_USER', 'user', $2, $3)`,
      [req.user.id, id, JSON.stringify(body)]
    );

    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/users/:id/reset-password', requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = resetPasswordSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(body.newPassword, 10);

    const result = await query(
      `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING id`,
      [passwordHash, id]
    );

    if (result.rowCount === 0) {
      throw new AppError(404, 'User not found');
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'ADMIN_RESET_PASSWORD', 'user', $2, '{}')`,
      [req.user.id, id]
    );

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

// 3. Audit Logs Viewer
adminRouter.get('/audit-logs', async (req, res, next) => {
  try {
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType : null;
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const params = [limit];
    let whereClause = '';

    if (entityType) {
      params.push(entityType);
      whereClause = `WHERE a.entity_type = $2`;
    }

    const result = await query(
      `SELECT a.id, a.action, a.entity_type AS "entityType", a.entity_id AS "entityId",
              a.payload, a.created_at AS "createdAt",
              u.id AS "userId", u.username AS "username", u.full_name AS "userName"
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT $1`,
      params
    );

    res.json({ auditLogs: result.rows });
  } catch (err) {
    next(err);
  }
});

// 4. Data Backup & Restore (Admin Only)
adminRouter.get('/backups', async (_req, res, next) => {
  try {
    const backups = await listBackupFiles();
    res.json({ backups });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/backups', requireRole('admin'), async (req, res, next) => {
  try {
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';
    const backup = await createBackupFile({ prefix: 'manual', note });

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, payload)
       VALUES ($1, 'CREATE_BACKUP', 'system', $2)`,
      [req.user.id, JSON.stringify({ filename: backup.filename, note: backup.note })]
    );

    res.status(201).json({ backup });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/backups/:filename/download', requireRole('admin'), async (req, res, next) => {
  try {
    const snapshot = await readBackupFile(req.params.filename);
    const downloadName = req.params.filename.replace(/\.bak$/, '.json');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.send(JSON.stringify(snapshot, null, 2));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/backups/:filename/restore', requireRole('admin'), async (req, res, next) => {
  try {
    const snapshot = await readBackupFile(req.params.filename);
    const result = await restoreFromSnapshot(snapshot, req.user.id);
    res.json({ message: 'กู้คืนข้อมูลสำเร็จ', ...result });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/backups/restore-upload', requireRole('admin'), async (req, res, next) => {
  try {
    const result = await restoreFromSnapshot(req.body?.snapshot, req.user.id);
    res.json({ message: 'กู้คืนข้อมูลจากไฟล์อัปโหลดสำเร็จ', ...result });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/backups/:filename', requireRole('admin'), async (req, res, next) => {
  try {
    await deleteBackupFile(req.params.filename);
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, payload)
       VALUES ($1, 'DELETE_BACKUP', 'system', $2)`,
      [req.user.id, JSON.stringify({ filename: req.params.filename })]
    );
    res.json({ message: 'ลบไฟล์สำรองข้อมูลเรียบร้อย' });
  } catch (err) {
    next(err);
  }
});
