import { Router } from 'express';
import { query } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';
import { calculateWeightedScore, evaluateKpi } from '../../utils/kpiCalculator.js';

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);

dashboardRouter.get('/executive', async (req, res, next) => {
  try {
    const period =
      typeof req.query.period === 'string' && req.query.period.trim().length > 0
        ? req.query.period.trim()
        : new Date().toISOString().slice(0, 7);

    const departmentId =
      typeof req.query.departmentId === 'string' && req.query.departmentId.trim().length > 0
        ? req.query.departmentId.trim()
        : null;

    const params = [period];
    let deptFilter = '';
    if (departmentId) {
      params.push(departmentId);
      deptFilter = `AND k.department_id = $2`;
    }

    const result = await query(
      `SELECT
         k.id,
         k.code,
         k.name,
         k.unit,
         k.direction,
         k.frequency,
         k.weight::float AS weight,
         k.green_threshold::float AS "greenThreshold",
         k.amber_threshold::float AS "amberThreshold",
         k.department_id AS "departmentId",
         d.name AS "departmentName",
         t.target_value::float AS target,
         a.actual_value::float AS actual,
         a.recorded_at AS "lastUpdated",
         a.note AS "latestNote",
         COALESCE(ap.open_count, 0)::int AS "openActionPlans"
       FROM kpis k
       LEFT JOIN departments d ON d.id = k.department_id
       LEFT JOIN kpi_targets t ON t.kpi_id = k.id AND t.period_key = $1
       LEFT JOIN (
         SELECT kpi_id, actual_value, recorded_at, note,
                ROW_NUMBER() OVER (PARTITION BY kpi_id ORDER BY recorded_at DESC) AS rn
         FROM kpi_actuals
         WHERE period_key = $1
       ) a ON a.kpi_id = k.id AND a.rn = 1
       LEFT JOIN (
         SELECT kpi_id, COUNT(*) AS open_count
         FROM kpi_action_plans
         WHERE status != 'resolved'
         GROUP BY kpi_id
       ) ap ON ap.kpi_id = k.id
       WHERE k.is_active = TRUE ${deptFilter}
       ORDER BY CASE WHEN d.name IS NULL THEN 1 ELSE 0 END, d.name ASC, k.code ASC`,
      params
    );

    const statusCounts = { green: 0, amber: 0, red: 0, no_data: 0 };
    const deptGroups = new Map();

    const scorecards = result.rows.map((row) => {
      const evaluation = evaluateKpi({
        actual: row.actual,
        target: row.target,
        direction: row.direction,
        greenThreshold: row.greenThreshold,
        amberThreshold: row.amberThreshold,
      });

      statusCounts[evaluation.status] += 1;

      const card = {
        ...row,
        ...evaluation,
      };

      const deptKey = row.departmentId || 'unassigned';
      if (!deptGroups.has(deptKey)) {
        deptGroups.set(deptKey, {
          departmentId: row.departmentId,
          departmentName: row.departmentName || 'ไม่ระบุแผนก',
          totalKpis: 0,
          green: 0,
          amber: 0,
          red: 0,
          no_data: 0,
          items: [],
        });
      }
      const group = deptGroups.get(deptKey);
      group.totalKpis += 1;
      group[evaluation.status] += 1;
      group.items.push({ achievementPct: evaluation.achievementPct, weight: row.weight });

      return card;
    });

    const overallScore = calculateWeightedScore(
      scorecards.map((s) => ({ achievementPct: s.achievementPct, weight: s.weight }))
    );

    const departmentSummary = Array.from(deptGroups.values()).map((g) => ({
      departmentId: g.departmentId,
      departmentName: g.departmentName,
      totalKpis: g.totalKpis,
      score: calculateWeightedScore(g.items),
      statusCounts: {
        green: g.green,
        amber: g.amber,
        red: g.red,
        no_data: g.no_data,
      },
    }));

    res.json({
      period,
      summary: {
        overallScore,
        totalKpis: scorecards.length,
        statusCounts,
      },
      departmentSummary,
      scorecards,
    });
  } catch (err) {
    next(err);
  }
});
