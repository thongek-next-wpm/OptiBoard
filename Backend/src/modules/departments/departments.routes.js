import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const departmentsRouter = Router();

const createDepartmentSchema = z.object({
  code: z.string().min(2).max(32),
  name: z.string().min(2).max(120),
  parentId: z.string().min(1).nullable().optional(),
});

const updateDepartmentSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  parentId: z.string().min(1).nullable().optional(),
});

departmentsRouter.use(authenticate);

departmentsRouter.get('/', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT id, code, name, parent_id AS "parentId", created_at AS "createdAt"
       FROM departments
       ORDER BY name ASC`
    );
    res.json({ departments: result.rows });
  } catch (err) {
    next(err);
  }
});

departmentsRouter.post('/', requireRole('admin', 'executive'), async (req, res, next) => {
  try {
    const body = createDepartmentSchema.parse(req.body);
    const result = await query(
      `INSERT INTO departments (code, name, parent_id)
       VALUES ($1, $2, $3)
       RETURNING id, code, name, parent_id AS "parentId", created_at AS "createdAt"`,
      [body.code.toUpperCase(), body.name, body.parentId ?? null]
    );
    res.status(201).json({ department: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

departmentsRouter.patch('/:id', requireRole('admin', 'executive'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = updateDepartmentSchema.parse(req.body);
    const fields = [];
    const values = [];

    if (body.name !== undefined) {
      values.push(body.name);
      fields.push(`name = $${values.length}`);
    }
    if (body.parentId !== undefined) {
      values.push(body.parentId);
      fields.push(`parent_id = $${values.length}`);
    }

    if (fields.length === 0) {
      throw new AppError(400, 'No fields provided to update');
    }

    values.push(id);
    const result = await query(
      `UPDATE departments
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING id, code, name, parent_id AS "parentId", updated_at AS "updatedAt"`,
      values
    );

    if (result.rowCount === 0) {
      throw new AppError(404, 'Department not found');
    }

    res.json({ department: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

departmentsRouter.delete('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM departments WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      throw new AppError(404, 'Department not found');
    }
    res.json({ message: 'Department deleted successfully' });
  } catch (err) {
    next(err);
  }
});
