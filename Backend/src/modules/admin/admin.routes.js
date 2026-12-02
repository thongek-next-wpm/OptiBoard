import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const adminRouter = Router();

const createUserSchema = z.object({
  username: z.string().trim().min(2).max(100),
  password: z.string().min(8),
  fullName: z.string().trim().min(2).max(120),
  role: z.enum(['admin', 'executive', 'manager', 'analyst']),
  departmentId: z.string().uuid().nullable().optional(),
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  role: z.enum(['admin', 'executive', 'manager', 'analyst']).optional(),
  departmentId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
});

const resetPasswordSchema = z.object({
  newPassword: z.string().min(8),
});

adminRouter.use(authenticate);
adminRouter.use(requireRole('admin', 'executive'));

// 1. System Status & Database Summary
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
      database: 'connected',
      stats: dbStats.rows[0],
    });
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
       RETURNING id, email, full_name AS "fullName", role, department_id AS "departmentId", is_active AS "isActive"`,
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
