const DEMO_STORAGE_KEY = 'optiboard_demo_state_v1';
const DEMO_USER_KEY = 'optiboard_demo_user';

const DEMO_USERS = [
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    username: 'EMP001',
    fullName: 'สมชาย วงศ์บริหาร',
    role: 'executive',
    departmentId: '11111111-1111-1111-1111-111111111111',
  },
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    username: 'EMP002',
    fullName: 'นารี พัฒนาการขาย',
    role: 'manager',
    departmentId: '22222222-2222-2222-2222-222222222222',
  },
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
    username: 'EMP003',
    fullName: 'กิตติพงศ์ วิเคราะห์ข้อมูล',
    role: 'analyst',
    departmentId: '11111111-1111-1111-1111-111111111111',
  },
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa0',
    username: 'admin',
    fullName: 'ผู้ดูแลระบบหลัก',
    role: 'admin',
    departmentId: '55555555-5555-5555-5555-555555555555',
  },
];

function createInitialState() {
  return {
    kpis: [
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
        code: 'REV-MRR',
        name: 'รายได้ประจำรายเดือน',
        description: 'รายได้ต่อเนื่องรายเดือนจากสัญญาบริการที่เปิดใช้งานทั้งหมด',
        unit: 'บาท',
        direction: 'higher_is_better',
        frequency: 'monthly',
        weight: 3,
        greenThreshold: 100,
        amberThreshold: 85,
        departmentId: '22222222-2222-2222-2222-222222222222',
        departmentName: 'ฝ่ายขายและรายได้',
      },
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
        code: 'CUST-CHURN',
        name: 'อัตราการยกเลิกสัญญาของลูกค้า',
        description: 'สัดส่วนลูกค้าที่ยกเลิกบริการในแต่ละเดือน (ยิ่งน้อยยิ่งดี)',
        unit: '%',
        direction: 'lower_is_better',
        frequency: 'monthly',
        weight: 2,
        greenThreshold: 100,
        amberThreshold: 80,
        departmentId: '22222222-2222-2222-2222-222222222222',
        departmentName: 'ฝ่ายขายและรายได้',
      },
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3',
        code: 'OPS-SLA',
        name: 'อัตราจัดส่งสินค้าตรงเวลาตามเกณฑ์',
        description: 'สัดส่วนคำสั่งซื้อที่จัดส่งถึงลูกค้าทันตามกำหนดเวลา',
        unit: '%',
        direction: 'higher_is_better',
        frequency: 'monthly',
        weight: 2,
        greenThreshold: 100,
        amberThreshold: 90,
        departmentId: '33333333-3333-3333-3333-333333333333',
        departmentName: 'ฝ่ายปฏิบัติการและจัดส่ง',
      },
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4',
        code: 'FIN-MARGIN',
        name: 'อัตรากำไรสุทธิ',
        description: 'สัดส่วนกำไรสุทธิเทียบกับรายได้รวมทั้งหมดของบริษัท',
        unit: '%',
        direction: 'higher_is_better',
        frequency: 'monthly',
        weight: 3,
        greenThreshold: 100,
        amberThreshold: 85,
        departmentId: '44444444-4444-4444-4444-444444444444',
        departmentName: 'ฝ่ายการเงินและบัญชี',
      },
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5',
        code: 'IT-UPTIME',
        name: 'ความพร้อมใช้งานของระบบสารสนเทศ',
        description: 'สัดส่วนเวลาที่ระบบเครือข่ายและเซิร์ฟเวอร์หลักทำงานได้ปกติ',
        unit: '%',
        direction: 'higher_is_better',
        frequency: 'monthly',
        weight: 2,
        greenThreshold: 100,
        amberThreshold: 98,
        departmentId: '55555555-5555-5555-5555-555555555555',
        departmentName: 'ฝ่ายเทคโนโลยีสารสนเทศ (IT)',
      },
    ],
    targets: [
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', periodKey: '2026-10', targetValue: 5000000 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', periodKey: '2026-11', targetValue: 5200000 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', periodKey: '2026-12', targetValue: 5500000 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', periodKey: '2026-10', targetValue: 2.5 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', periodKey: '2026-11', targetValue: 2.5 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', periodKey: '2026-12', targetValue: 2.0 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', periodKey: '2026-12', targetValue: 98.0 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', periodKey: '2026-12', targetValue: 22.0 },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', periodKey: '2026-12', targetValue: 99.9 },
    ],
    actuals: [
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', periodKey: '2026-10', actualValue: 5120000, note: 'ยอดต้นไตรมาส 4 เติบโตตามเป้า', recordedAt: '2026-10-31T10:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', periodKey: '2026-11', actualValue: 4980000, note: 'ชะลอตัวจากการเลื่อนต่อสัญญาองค์กร', recordedAt: '2026-11-30T10:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', periodKey: '2026-12', actualValue: 5610000, note: 'ปิดดีลลูกค้ารายใหญ่ช่วงสิ้นปีสำเร็จ', recordedAt: '2026-12-07T09:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', periodKey: '2026-10', actualValue: 2.2, note: 'อยู่ในเกณฑ์ปกติ', recordedAt: '2026-10-31T10:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', periodKey: '2026-11', actualValue: 2.9, note: 'ลูกค้ารายย่อยยกเลิกเพิ่มขึ้น', recordedAt: '2026-11-30T10:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', periodKey: '2026-12', actualValue: 2.4, note: 'ดีขึ้นหลังจัดแคมเปญดูแลลูกค้า', recordedAt: '2026-12-07T09:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', periodKey: '2026-12', actualValue: 94.5, note: 'ขนส่งหนาแน่นช่วงเทศกาลปลายปี', recordedAt: '2026-12-07T09:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', periodKey: '2026-12', actualValue: 23.4, note: 'ควบคุมต้นทุนการดำเนินงานได้ดีขึ้น', recordedAt: '2026-12-07T09:00:00Z' },
      { kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', periodKey: '2026-12', actualValue: 99.95, note: 'ระบบเซิร์ฟเวอร์ทำงานเสถียรตามเป้าหมาย', recordedAt: '2026-12-07T09:00:00Z' },
    ],
    actionPlans: [
      {
        id: 'cccccccc-cccc-cccc-cccc-ccccccccccc1',
        kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
        kpiCode: 'CUST-CHURN',
        kpiName: 'อัตราการยกเลิกสัญญาของลูกค้า',
        periodKey: '2026-12',
        title: 'แคมเปญดูแลลูกค้ากลุ่มเสี่ยงก่อนต่อสัญญา',
        actionPlan: 'ทีม Customer Success โทรติดตามลูกค้าที่ใช้งานลดลงและเสนอแพ็กเกจปรับปรุงการใช้งาน',
        status: 'in_progress',
        dueDate: '2026-12-25',
      },
      {
        id: 'cccccccc-cccc-cccc-cccc-ccccccccccc2',
        kpiId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3',
        kpiName: 'อัตราจัดส่งสินค้าตรงเวลาตามเกณฑ์',
        kpiCode: 'OPS-SLA',
        periodKey: '2026-12',
        title: 'เพิ่มรอบรถจัดส่งช่วงปลายปี',
        actionPlan: 'ประสานงานผู้ให้บริการขนส่งสำรองเพื่อรองรับปริมาณคำสั่งซื้อช่วงเทศกาล',
        status: 'open',
        dueDate: '2026-12-20',
      },
    ],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const initial = createInitialState();
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveState(state) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

function evaluateKpi({ actual, target, direction, greenThreshold = 100, amberThreshold = 85 }) {
  if (actual === null || actual === undefined || target === null || target === undefined) {
    return { achievementPct: null, variance: null, status: 'no_data' };
  }
  const a = Number(actual);
  const t = Number(target);
  let achievementPct = 0;
  let variance = 0;

  if (direction === 'lower_is_better') {
    achievementPct = a === 0 ? (t === 0 ? 100 : 200) : (t / a) * 100;
    variance = t - a;
  } else {
    achievementPct = t === 0 ? (a === 0 ? 100 : 200) : (a / t) * 100;
    variance = a - t;
  }

  achievementPct = Number(achievementPct.toFixed(2));
  variance = Number(variance.toFixed(2));

  let status = 'red';
  if (achievementPct >= greenThreshold) status = 'green';
  else if (achievementPct >= amberThreshold) status = 'amber';

  return { achievementPct, variance, status };
}

function calculateWeightedScore(items) {
  const valid = items.filter((i) => i.achievementPct !== null && i.achievementPct !== undefined);
  if (valid.length === 0) return null;
  let totalWeight = 0;
  let weightedSum = 0;
  for (const item of valid) {
    const w = Number(item.weight || 1);
    totalWeight += w;
    weightedSum += Number(item.achievementPct) * w;
  }
  return totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(2)) : null;
}

export function isDemoMode() {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return true;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) return true;
  return false;
}

export async function demoRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const state = loadState();

  if (path === '/api/auth/login' && method === 'POST') {
    const uname = String(body.username || '').trim().toLowerCase();
    const user = DEMO_USERS.find((u) => u.username.toLowerCase() === uname);
    if (!user || body.password !== 'Password123!') {
      throw new Error('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (Demo: EMP001 / Password123!)');
    }
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
    return { token: `demo-token-${user.username}`, user };
  }

  if (path === '/api/auth/me') {
    const raw = localStorage.getItem(DEMO_USER_KEY);
    if (!raw) throw new Error('กรุณาเข้าสู่ระบบ');
    return { user: JSON.parse(raw) };
  }

  if (path === '/api/auth/heartbeat') {
    return { ok: true };
  }

  if (path.startsWith('/api/dashboard/executive')) {
    const url = new URL(path, 'http://localhost');
    const period = url.searchParams.get('period') || '2026-12';
    const statusCounts = { green: 0, amber: 0, red: 0, no_data: 0 };
    const deptGroups = new Map();

    const scorecards = state.kpis.map((kpi) => {
      const targetRow = state.targets.find((t) => t.kpiId === kpi.id && t.periodKey === period);
      const actualRows = state.actuals
        .filter((a) => a.kpiId === kpi.id && a.periodKey === period)
        .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));
      const latestActual = actualRows[0];
      const openActionPlans = state.actionPlans.filter(
        (ap) => ap.kpiId === kpi.id && ap.status !== 'resolved'
      ).length;

      const evaluation = evaluateKpi({
        actual: latestActual ? latestActual.actualValue : null,
        target: targetRow ? targetRow.targetValue : null,
        direction: kpi.direction,
        greenThreshold: kpi.greenThreshold,
        amberThreshold: kpi.amberThreshold,
      });

      statusCounts[evaluation.status] += 1;

      const deptKey = kpi.departmentId || 'unassigned';
      if (!deptGroups.has(deptKey)) {
        deptGroups.set(deptKey, {
          departmentId: kpi.departmentId,
          departmentName: kpi.departmentName,
          totalKpis: 0,
          green: 0,
          amber: 0,
          red: 0,
          no_data: 0,
          items: [],
        });
      }
      const g = deptGroups.get(deptKey);
      g.totalKpis += 1;
      g[evaluation.status] += 1;
      g.items.push({ achievementPct: evaluation.achievementPct, weight: kpi.weight });

      return {
        ...kpi,
        target: targetRow ? targetRow.targetValue : null,
        actual: latestActual ? latestActual.actualValue : null,
        lastUpdated: latestActual ? latestActual.recordedAt : null,
        latestNote: latestActual ? latestActual.note : null,
        openActionPlans,
        ...evaluation,
      };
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

    return {
      period,
      summary: {
        overallScore,
        totalKpis: scorecards.length,
        statusCounts,
      },
      departmentSummary,
      scorecards,
    };
  }

  if (path === '/api/kpis' && method === 'GET') {
    return { kpis: state.kpis };
  }

  if (path === '/api/kpis/action-plans' && method === 'GET') {
    return { actionPlans: state.actionPlans };
  }

  const historyMatch = path.match(/^\/api\/kpis\/([^/]+)\/history$/);
  if (historyMatch && method === 'GET') {
    const kpiId = historyMatch[1];
    const kpi = state.kpis.find((k) => k.id === kpiId);
    const periods = Array.from(
      new Set([
        ...state.targets.filter((t) => t.kpiId === kpiId).map((t) => t.periodKey),
        ...state.actuals.filter((a) => a.kpiId === kpiId).map((a) => a.periodKey),
      ])
    ).sort();

    const history = periods.map((periodKey) => {
      const t = state.targets.find((row) => row.kpiId === kpiId && row.periodKey === periodKey);
      const a = state.actuals
        .filter((row) => row.kpiId === kpiId && row.periodKey === periodKey)
        .sort((x, y) => new Date(y.recordedAt) - new Date(x.recordedAt))[0];
      return {
        periodKey,
        target: t ? t.targetValue : null,
        actual: a ? a.actualValue : null,
        note: a ? a.note : null,
      };
    });
    return { kpi, history };
  }

  const actualMatch = path.match(/^\/api\/kpis\/([^/]+)\/actuals$/);
  if (actualMatch && method === 'POST') {
    const kpiId = actualMatch[1];
    state.actuals.push({
      kpiId,
      periodKey: body.periodKey,
      actualValue: Number(body.actualValue),
      note: body.note || '',
      recordedAt: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true };
  }

  const planMatch = path.match(/^\/api\/kpis\/([^/]+)\/action-plans$/);
  if (planMatch && method === 'POST') {
    const kpiId = planMatch[1];
    const kpi = state.kpis.find((k) => k.id === kpiId);
    const newPlan = {
      id: `demo-plan-${Date.now()}`,
      kpiId,
      kpiCode: kpi?.code || '',
      kpiName: kpi?.name || '',
      periodKey: body.periodKey,
      title: body.title,
      actionPlan: body.actionPlan,
      dueDate: body.dueDate || null,
      status: 'open',
    };
    state.actionPlans.unshift(newPlan);
    saveState(state);
    return { actionPlan: newPlan };
  }

  const resolveMatch = path.match(/^\/api\/kpis\/action-plans\/([^/]+)$/);
  if (resolveMatch && method === 'PATCH') {
    const planId = resolveMatch[1];
    const plan = state.actionPlans.find((p) => p.id === planId);
    if (plan) {
      plan.status = body.status || 'resolved';
      saveState(state);
    }
    return { actionPlan: plan };
  }

  throw new Error('ไม่พบคำขอในโหมด Demo');
}
