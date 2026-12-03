import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const kpisRouter = Router();

const createKpiSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  description: z.string().optional(),
  unit: z.string().trim().min(1).max(32).default('%'),
  direction: z.enum(['higher_is_better', 'lower_is_better']).default('higher_is_better'),
  frequency: z.enum(['daily', 'monthly', 'quarterly', 'yearly']).default('monthly'),
  weight: z.number().nonnegative().default(1),
  greenThreshold: z.number().default(100),
  amberThreshold: z.number().default(80),
  departmentId: z.string().min(1).nullable().optional(),
  ownerId: z.string().min(1).nullable().optional(),
  parentKpiId: z.string().min(1).nullable().optional(),
});

const upsertTargetSchema = z.object({
  periodKey: z.string().min(4).max(32),
  targetValue: z.number(),
});

const recordActualSchema = z.object({
  periodKey: z.string().min(4).max(32),
  actualValue: z.number(),
  source: z.string().max(64).default('manual'),
  note: z.string().max(500).optional(),
});

const bulkImportSchema = z.object({
  rows: z
    .array(
      z.object({
        kpiCode: z.string().trim().min(1),
        periodKey: z.string().trim().min(4).max(32),
        actualValue: z.number(),
        source: z.string().max(64).default('csv_import'),
        note: z.string().max(500).optional(),
      })
    )
    .min(1)
    .max(500),
});

const createActionPlanSchema = z.object({
  periodKey: z.string().min(4).max(32),
  title: z.string().min(3).max(200),
  rootCause: z.string().optional(),
  actionPlan: z.string().min(3),
  dueDate: z.string().optional(),
});

const updateKpiSchema = createKpiSchema
  .partial()
  .omit({ code: true })
  .extend({ isActive: z.boolean().optional() });

const updateActionPlanSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved']).optional(),
  actionPlan: z.string().min(3).optional(),
  dueDate: z.string().nullable().optional(),
});

kpisRouter.use(authenticate);

kpisRouter.get('/', async (req, res, next) => {
  try {
    const departmentId = typeof req.query.departmentId === 'string' ? req.query.departmentId : null;
    const includeInactive = req.query.includeInactive === 'true';
    const params = [];
    const conditions = [];

    if (!includeInactive) {
      conditions.push('k.is_active = TRUE');
    }
    if (departmentId) {
      params.push(departmentId);
      conditions.push(`k.department_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT k.id, k.code, k.name, k.description, k.unit, k.direction, k.frequency,
              k.weight::float AS weight,
              k.green_threshold::float AS "greenThreshold",
              k.amber_threshold::float AS "amberThreshold",
              k.department_id AS "departmentId",
              d.name AS "departmentName",
              k.owner_id AS "ownerId",
              k.parent_kpi_id AS "parentKpiId",
              k.is_active AS "isActive"
       FROM kpis k
       LEFT JOIN departments d ON d.id = k.department_id
       ${whereClause}
       ORDER BY k.code ASC`,
      params
    );

    res.json({ kpis: result.rows });
  } catch (err) {
    next(err);
  }
});

// List all Action Plans across KPIs
kpisRouter.get('/action-plans', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : null;
    const params = [];
    let whereClause = '';

    if (status) {
      params.push(status);
      whereClause = 'WHERE ap.status = $1';
    }

    const result = await query(
      `SELECT ap.id, ap.kpi_id AS "kpiId", k.code AS "kpiCode", k.name AS "kpiName",
              ap.period_key AS "periodKey", ap.title, ap.root_cause AS "rootCause",
              ap.action_plan AS "actionPlan", ap.status, ap.due_date AS "dueDate",
              u.full_name AS "ownerName", ap.created_at AS "createdAt"
       FROM kpi_action_plans ap
       JOIN kpis k ON k.id = ap.kpi_id
       LEFT JOIN users u ON u.id = ap.owner_id
       ${whereClause}
       ORDER BY
         CASE ap.status WHEN 'open' THEN 1 WHEN 'in_progress' THEN 2 ELSE 3 END,
         ap.created_at DESC`,
      params
    );

    res.json({ actionPlans: result.rows });
  } catch (err) {
    next(err);
  }
});

// Bulk CSV/JSON Import of Actual Values
kpisRouter.post(
  '/import-actuals',
  requireRole('admin', 'executive', 'manager', 'analyst'),
  async (req, res, next) => {
    try {
      const { rows } = bulkImportSchema.parse(req.body);
      const kpisResult = await query('SELECT id, code FROM kpis WHERE is_active = TRUE');
      const codeToId = new Map(
        kpisResult.rows.map((r) => [String(r.code).toUpperCase(), r.id])
      );

      let importedCount = 0;
      const errors = [];

      for (let i = 0; i < rows.length; i += 1) {
        const item = rows[i];
        const kpiId = codeToId.get(item.kpiCode.toUpperCase());
        if (!kpiId) {
          errors.push({ row: i + 1, kpiCode: item.kpiCode, error: 'Active KPI code not found' });
          continue;
        }

        await query(
          `INSERT INTO kpi_actuals (kpi_id, period_key, actual_value, source, note, created_by)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [kpiId, item.periodKey, item.actualValue, item.source || 'csv_import', item.note ?? null, req.user.id]
        );
        importedCount += 1;
      }

      await query(
        `INSERT INTO audit_logs (user_id, action, entity_type, payload)
         VALUES ($1, 'BULK_IMPORT_ACTUALS', 'kpi_actual', $2)`,
        [req.user.id, JSON.stringify({ importedCount, errorCount: errors.length })]
      );

      res.status(201).json({ importedCount, errorCount: errors.length, errors });
    } catch (err) {
      next(err);
    }
  }
);

kpisRouter.post('/', requireRole('admin', 'executive', 'manager'), async (req, res, next) => {
  try {
    const body = createKpiSchema.parse(req.body);
    const result = await query(
      `INSERT INTO kpis (
         code, name, description, unit, direction, frequency,
         weight, green_threshold, amber_threshold,
         department_id, owner_id, parent_kpi_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id, code, name, unit, direction, frequency,
                 weight::float AS weight,
                 green_threshold::float AS "greenThreshold",
                 amber_threshold::float AS "amberThreshold",
                 department_id AS "departmentId"`,
      [
        body.code.toUpperCase(),
        body.name,
        body.description ?? null,
        body.unit,
        body.direction,
        body.frequency,
        body.weight,
        body.greenThreshold,
        body.amberThreshold,
        body.departmentId ?? null,
        body.ownerId ?? req.user.id,
        body.parentKpiId ?? null,
      ]
    );

    const kpi = result.rows[0];
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'CREATE_KPI', 'kpi', $2, $3)`,
      [req.user.id, kpi.id, JSON.stringify(body)]
    );

    res.status(201).json({ kpi });
  } catch (err) {
    next(err);
  }
});

kpisRouter.put('/:id/target', requireRole('admin', 'executive', 'manager'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = upsertTargetSchema.parse(req.body);

    const result = await query(
      `INSERT INTO kpi_targets (kpi_id, period_key, target_value, created_by)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (kpi_id, period_key)
       DO UPDATE SET target_value = EXCLUDED.target_value, updated_at = NOW()
       RETURNING id, kpi_id AS "kpiId", period_key AS "periodKey", target_value::float AS "targetValue"`,
      [id, body.periodKey, body.targetValue, req.user.id]
    );

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'UPSERT_TARGET', 'kpi', $2, $3)`,
      [req.user.id, id, JSON.stringify(body)]
    );

    res.json({ target: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

kpisRouter.post('/:id/actuals', requireRole('admin', 'executive', 'manager', 'analyst'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = recordActualSchema.parse(req.body);

    const result = await query(
      `INSERT INTO kpi_actuals (kpi_id, period_key, actual_value, source, note, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, kpi_id AS "kpiId", period_key AS "periodKey",
                 actual_value::float AS "actualValue", source, note, recorded_at AS "recordedAt"`,
      [id, body.periodKey, body.actualValue, body.source, body.note ?? null, req.user.id]
    );

    res.status(201).json({ actual: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

kpisRouter.get('/:id/history', async (req, res, next) => {
  try {
    const { id } = req.params;
    const kpiCheck = await query(
      'SELECT id, code, name, unit, direction, green_threshold::float AS "greenThreshold", amber_threshold::float AS "amberThreshold" FROM kpis WHERE id = $1',
      [id]
    );
    if (kpiCheck.rowCount === 0) {
      throw new AppError(404, 'KPI not found');
    }

    const history = await query(
      `SELECT
         p.period_key AS "periodKey",
         t.target_value::float AS target,
         a.actual_value::float AS actual,
         a.recorded_at AS "recordedAt",
         a.source
       FROM (
         SELECT period_key FROM kpi_targets WHERE kpi_id = $1
         UNION
         SELECT period_key FROM kpi_actuals WHERE kpi_id = $1
       ) p
       LEFT JOIN kpi_targets t ON t.kpi_id = $1 AND t.period_key = p.period_key
       LEFT JOIN (
         SELECT period_key, actual_value, recorded_at, source,
                ROW_NUMBER() OVER (PARTITION BY period_key ORDER BY recorded_at DESC) AS rn
         FROM kpi_actuals
         WHERE kpi_id = $1
       ) a ON a.period_key = p.period_key AND a.rn = 1
       ORDER BY p.period_key ASC`,
      [id]
    );

    res.json({ kpi: kpiCheck.rows[0], history: history.rows });
  } catch (err) {
    next(err);
  }
});

kpisRouter.post('/:id/action-plans', requireRole('admin', 'executive', 'manager'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = createActionPlanSchema.parse(req.body);

    const result = await query(
      `INSERT INTO kpi_action_plans (kpi_id, period_key, title, root_cause, action_plan, owner_id, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, kpi_id AS "kpiId", period_key AS "periodKey", title, status, due_date AS "dueDate"`,
      [id, body.periodKey, body.title, body.rootCause ?? null, body.actionPlan, req.user.id, body.dueDate ?? null]
    );

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'CREATE_ACTION_PLAN', 'action_plan', $2, $3)`,
      [req.user.id, result.rows[0].id, JSON.stringify({ kpiId: id, title: body.title })]
    );

    res.status(201).json({ actionPlan: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

kpisRouter.patch('/:id', requireRole('admin', 'executive', 'manager'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = updateKpiSchema.parse(req.body);

    const columnMap = {
      name: 'name',
      description: 'description',
      unit: 'unit',
      direction: 'direction',
      frequency: 'frequency',
      weight: 'weight',
      greenThreshold: 'green_threshold',
      amberThreshold: 'amber_threshold',
      departmentId: 'department_id',
      ownerId: 'owner_id',
      parentKpiId: 'parent_kpi_id',
      isActive: 'is_active',
    };

    const fields = [];
    const values = [];

    for (const [key, col] of Object.entries(columnMap)) {
      if (body[key] !== undefined) {
        values.push(body[key]);
        fields.push(`${col} = $${values.length}`);
      }
    }

    if (fields.length === 0) {
      throw new AppError(400, 'No fields provided to update');
    }

    values.push(id);
    const result = await query(
      `UPDATE kpis
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING id, code, name, unit, direction, frequency,
                 weight::float AS weight,
                 green_threshold::float AS "greenThreshold",
                 amber_threshold::float AS "amberThreshold",
                 department_id AS "departmentId",
                 is_active AS "isActive"`,
      values
    );

    if (result.rowCount === 0) {
      throw new AppError(404, 'KPI not found');
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'UPDATE_KPI', 'kpi', $2, $3)`,
      [req.user.id, id, JSON.stringify(body)]
    );

    res.json({ kpi: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

kpisRouter.delete('/:id', requireRole('admin', 'executive'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `UPDATE kpis SET is_active = FALSE, updated_at = NOW()
       WHERE id = $1 AND is_active = TRUE
       RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      throw new AppError(404, 'KPI not found');
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'DEACTIVATE_KPI', 'kpi', $2, '{}')`,
      [req.user.id, id]
    );

    res.json({ message: 'KPI deactivated successfully' });
  } catch (err) {
    next(err);
  }
});

kpisRouter.patch('/action-plans/:planId', requireRole('admin', 'executive', 'manager'), async (req, res, next) => {
  try {
    const { planId } = req.params;
    const body = updateActionPlanSchema.parse(req.body);

    const fields = [];
    const values = [];

    if (body.status !== undefined) {
      values.push(body.status);
      fields.push(`status = $${values.length}`);
    }
    if (body.actionPlan !== undefined) {
      values.push(body.actionPlan);
      fields.push(`action_plan = $${values.length}`);
    }
    if (body.dueDate !== undefined) {
      values.push(body.dueDate);
      fields.push(`due_date = $${values.length}`);
    }

    if (fields.length === 0) {
      throw new AppError(400, 'No fields provided to update');
    }

    values.push(planId);
    const result = await query(
      `UPDATE kpi_action_plans
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING id, kpi_id AS "kpiId", period_key AS "periodKey", title, status, due_date AS "dueDate"`,
      values
    );

    if (result.rowCount === 0) {
      throw new AppError(404, 'Action plan not found');
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'UPDATE_ACTION_PLAN', 'action_plan', $2, $3)`,
      [req.user.id, planId, JSON.stringify(body)]
    );

    res.json({ actionPlan: result.rows[0] });
  } catch (err) {
    next(err);
  }
});
