const state = {
  token: localStorage.getItem('optiboard_token'),
  user: null,
  departments: [],
  kpis: [],
  users: [],
  scorecards: [],
  auditLogs: [],
  myCoords: null,
};

const ROLE_LABELS = {
  admin: 'ผู้ดูแลระบบ',
  executive: 'ผู้บริหาร',
  manager: 'หัวหน้าแผนก',
  analyst: 'ผู้วิเคราะห์ข้อมูล',
};

const STATUS_LABELS = {
  green: 'ผ่านเกณฑ์',
  amber: 'เฝ้าระวัง',
  red: 'ต่ำกว่าเกณฑ์',
  no_data: 'ไม่มีข้อมูล',
};

const PLAN_STATUS_LABELS = {
  open: 'รอดำเนินการ',
  in_progress: 'กำลังแก้ไข',
  resolved: 'แก้ไขเสร็จสิ้น',
};

const FREQ_LABELS = {
  daily: 'รายวัน',
  monthly: 'รายเดือน',
  quarterly: 'รายไตรมาส',
  yearly: 'รายปี',
};

const SOURCE_LABELS = {
  manual: 'บันทึกด้วยตนเอง',
  csv_import: 'นำเข้าไฟล์ CSV',
  erp_sync: 'ซิงก์ระบบบัญชี (ERP)',
  crm_sync: 'ซิงก์ระบบลูกค้า (CRM)',
  ops_db: 'ฐานข้อมูลปฏิบัติการ',
};

const ACTION_LABELS = {
  CREATE_KPI: 'สร้างตัวชี้วัดใหม่',
  UPDATE_KPI: 'แก้ไขตัวชี้วัด',
  DEACTIVATE_KPI: 'ปิดใช้งานตัวชี้วัด',
  UPSERT_TARGET: 'กำหนดค่าเป้าหมาย',
  BULK_IMPORT_ACTUALS: 'นำเข้าข้อมูลแบบกลุ่ม',
  CREATE_ACTION_PLAN: 'เปิดแผนแก้ไข',
  UPDATE_ACTION_PLAN: 'อัปเดตสถานะแผนแก้ไข',
  ADMIN_CREATE_USER: 'สร้างบัญชีผู้ใช้',
  ADMIN_UPDATE_USER: 'แก้ไขข้อมูลผู้ใช้',
  ADMIN_RESET_PASSWORD: 'รีเซ็ตรหัสผ่านผู้ใช้',
  USER_CHANGE_PASSWORD: 'เปลี่ยนรหัสผ่านส่วนตัว',
  CREATE_BACKUP: 'สร้างจุดสำรองข้อมูล',
  RESTORE_BACKUP: 'กู้คืนข้อมูลระบบ',
  DELETE_BACKUP: 'ลบไฟล์สำรองข้อมูล',
};

const ENTITY_LABELS = {
  user: 'ผู้ใช้งาน',
  kpi: 'ตัวชี้วัด',
  kpi_actual: 'ข้อมูลผลงานจริง',
  action_plan: 'แผนแก้ไข',
  system: 'ระบบและสำรองข้อมูล',
};

const PAYLOAD_KEY_LABELS = {
  username: 'ชื่อผู้ใช้',
  fullName: 'ชื่อ-นามสกุล',
  role: 'บทบาท',
  departmentId: 'รหัสแผนก',
  isActive: 'สถานะใช้งาน',
  code: 'รหัส',
  name: 'ชื่อ',
  unit: 'หน่วย',
  weight: 'น้ำหนัก',
  direction: 'ทิศทาง',
  frequency: 'ความถี่',
  greenThreshold: 'เกณฑ์สีเขียว(%)',
  amberThreshold: 'เกณฑ์สีเหลือง(%)',
  periodKey: 'รอบเวลา',
  targetValue: 'เป้าหมาย',
  importedCount: 'นำเข้าสำเร็จ(รายการ)',
  errorCount: 'ข้ามรายการ',
  kpiId: 'รหัสอ้างอิงตัวชี้วัด',
  title: 'หัวข้อ',
  status: 'สถานะ',
  filename: 'ไฟล์สำรอง',
  note: 'หมายเหตุ',
  snapshotCreatedAt: 'เวลาของข้อมูลสำรอง',
  kpis: 'จำนวนตัวชี้วัด',
  users: 'จำนวนผู้ใช้',
};

const $ = (selector) => document.querySelector(selector);

function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '-';
  return Number(val).toLocaleString('th-TH', { maximumFractionDigits: 2 });
}

function showToast(message, isError = false) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.style.borderColor = isError ? 'var(--red)' : 'var(--green)';
  toast.hidden = false;
  setTimeout(() => {
    toast.hidden = true;
  }, 3200);
}

function downloadCsv(filename, headers, rows) {
  const escapeCsv = (cell) => {
    const str = cell === null || cell === undefined ? '' : String(cell);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && state.token && path !== '/api/auth/login') {
      logout();
    }
    const detailMsg = Array.isArray(data.details)
      ? data.details.map((d) => `${d.path}: ${d.message}`).join(', ')
      : '';
    throw new Error(detailMsg ? `${data.error} (${detailMsg})` : data.error || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
  }
  return data;
}

let autoRefreshTimer = null;

function stopAutoRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

async function sendHeartbeat(extra = {}) {
  if (!state.token) return;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Bangkok';
  const payload = {
    timezone: tz,
    ...(state.myCoords || {}),
    ...extra,
  };
  try {
    await api('/api/auth/heartbeat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    // Ignore background heartbeat failure
  }
}

function startAutoRefresh() {
  stopAutoRefresh();
  autoRefreshTimer = setInterval(async () => {
    if (!state.token || document.hidden) return;
    await sendHeartbeat();
    const activeBtn = document.querySelector('.nav-item.active');
    const tab = activeBtn ? activeBtn.dataset.tab : 'overview';
    try {
      if (tab === 'overview') await loadOverview();
      else if (tab === 'system') await loadSystemTab();
      else if (tab === 'backup') await loadBackups();
      else if (tab === 'actions') await loadActionPlans();
      else if (tab === 'org') await loadUsers();
      else if (tab === 'kpis') await loadKpis();
    } catch (err) {
      console.error('Auto-refresh error:', err);
    }
  }, 8000);
}

function logout() {
  stopAutoRefresh();
  state.token = null;
  state.user = null;
  localStorage.removeItem('optiboard_token');
  $('#app-view').hidden = true;
  $('#login-view').hidden = false;
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-item').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
}

async function initSession() {
  if (!state.token) return;
  try {
    state.user = await api('/api/auth/me');
  } catch {
    logout();
    return;
  }

  $('#login-view').hidden = true;
  $('#app-view').hidden = false;
  const roleLabel = ROLE_LABELS[state.user.role] || state.user.role;
  $('#user-badge').textContent = `${state.user.fullName} (${state.user.username} • ${roleLabel})`;
  switchTab('kpis');

  try {
    await sendHeartbeat();
    await Promise.all([loadDepartments(), loadKpis()]);
    await loadOverview();
  } catch (err) {
    console.error('Initial dashboard load error:', err);
    showToast(`โหลดข้อมูลบางส่วนไม่สำเร็จ: ${err.message}`, true);
  }

  startAutoRefresh();
}

async function loadDepartments() {
  const { departments } = await api('/api/departments');
  state.departments = departments;
  const deptMap = new Map(departments.map((d) => [d.id, d]));

  const optionsHtml =
    `<option value="">-- ไม่ระบุแผนก --</option>` +
    departments.map((d) => `<option value="${esc(d.id)}">${esc(d.code)} - ${esc(d.name)}</option>`).join('');

  $('#filter-department').innerHTML =
    `<option value="">ทุกแผนก</option>` +
    departments.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
  $('#kpi-dept').innerHTML = optionsHtml;
  $('#edit-kpi-dept').innerHTML = optionsHtml;
  $('#user-dept').innerHTML = optionsHtml;
  $('#edit-user-dept').innerHTML = optionsHtml;
  $('#dept-parent').innerHTML =
    `<option value="">-- ไม่มีแผนกต้นสังกัด (ระดับบนสุด) --</option>` +
    departments.map((d) => `<option value="${esc(d.id)}">${esc(d.code)} - ${esc(d.name)}</option>`).join('');

  const isAdminOrExec = state.user && ['admin', 'executive'].includes(state.user.role);
  const isAdmin = state.user && state.user.role === 'admin';

  $('#departments-body').innerHTML = departments
    .map((d) => {
      const parent = d.parentId ? deptMap.get(d.parentId) : null;
      return `
        <tr>
          <td><strong>${esc(d.code)}</strong></td>
          <td>${esc(d.name)}</td>
          <td>${parent ? esc(parent.name) : '<span class="muted">-</span>'}</td>
          <td>
            <div class="action-group">
              ${isAdminOrExec ? `<button class="btn btn-ghost btn-sm" data-rename-dept="${esc(d.id)}" data-current-name="${esc(d.name)}">แก้ไขชื่อ</button>` : ''}
              ${isAdmin ? `<button class="btn btn-danger btn-sm" data-delete-dept="${esc(d.id)}">ลบ</button>` : ''}
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

async function loadKpis() {
  const showInactiveEl = $('#show-inactive-kpis');
  const includeInactive = showInactiveEl ? showInactiveEl.checked : false;
  const { kpis } = await api(`/api/kpis?includeInactive=${includeInactive}`);
  state.kpis = kpis;

  const activeKpis = kpis.filter((k) => (k.isActive === undefined ? true : Boolean(k.isActive)));
  const kpiOptions = activeKpis
    .map((k) => `<option value="${esc(k.id)}">${esc(k.code)} — ${esc(k.name)} (${esc(k.unit)})</option>`)
    .join('');

  const prevTargetKpi = $('#target-kpi-id').value;
  const prevActualKpi = $('#actual-kpi-id').value;
  const prevActionKpi = $('#action-kpi-id').value;

  $('#target-kpi-id').innerHTML = kpiOptions;
  $('#actual-kpi-id').innerHTML = kpiOptions;
  $('#action-kpi-id').innerHTML = kpiOptions;

  if (prevTargetKpi) $('#target-kpi-id').value = prevTargetKpi;
  if (prevActualKpi) $('#actual-kpi-id').value = prevActualKpi;
  if (prevActionKpi) $('#action-kpi-id').value = prevActionKpi;

  renderKpisTable();
}

function renderKpisTable() {
  const keyword = ($('#search-kpi-input').value || '').trim().toLowerCase();
  const filtered = state.kpis.filter((k) => {
    if (!keyword) return true;
    return (
      k.code.toLowerCase().includes(keyword) ||
      k.name.toLowerCase().includes(keyword) ||
      (k.departmentName || '').toLowerCase().includes(keyword)
    );
  });

  if (filtered.length === 0) {
    $('#kpis-body').innerHTML = `<tr><td colspan="8" class="muted">ไม่พบรายการตัวชี้วัด</td></tr>`;
    return;
  }

  $('#kpis-body').innerHTML = filtered
    .map((k) => {
      const active = k.isActive === undefined ? true : Boolean(k.isActive);
      const dirText = k.direction === 'higher_is_better' ? 'มากยิ่งดี' : 'น้อยยิ่งดี';
      const freqText = FREQ_LABELS[k.frequency] || k.frequency;
      return `
      <tr>
        <td><strong>${esc(k.code)}</strong></td>
        <td>${esc(k.name)} <span class="muted">(${esc(k.unit)})</span></td>
        <td>${esc(k.departmentName || '-')}</td>
        <td>${dirText} • <span class="muted">${esc(freqText)}</span></td>
        <td>${k.weight}</td>
        <td><span class="text-green">${k.greenThreshold}%</span> / <span class="text-amber">${k.amberThreshold}%</span></td>
        <td>
          <span class="badge ${active ? 'badge-green' : 'badge-no_data'}">${active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}</span>
        </td>
        <td>
          <div class="action-group">
            <button class="btn btn-ghost btn-sm" data-history-kpi="${esc(k.id)}">แนวโน้ม</button>
            <button class="btn btn-ghost btn-sm" data-edit-kpi="${esc(k.id)}">แก้ไข</button>
            ${
              active
                ? `<button class="btn btn-danger btn-sm" data-delete-kpi="${esc(k.id)}">ปิดใช้งาน</button>`
                : `<button class="btn btn-success btn-sm" data-restore-kpi="${esc(k.id)}">เปิดใช้งาน</button>`
            }
          </div>
        </td>
      </tr>`;
    })
    .join('');
}

async function loadOverview() {
  const period = $('#filter-period').value || '2026-12';
  const deptId = $('#filter-department').value;
  const qs = new URLSearchParams({ period });
  if (deptId) qs.set('departmentId', deptId);

  const data = await api(`/api/dashboard/executive?${qs.toString()}`);
  const { summary, departmentSummary = [], scorecards = [] } = data;
  state.scorecards = scorecards;

  $('#overview-period-label').textContent = `รอบการประเมินผล: ${period}`;

  $('#overview-stats').innerHTML = `
    <div class="stat-card"><div class="stat-label">คะแนนรวมถ่วงน้ำหนัก</div><div class="stat-value">${summary.overallScore !== null ? summary.overallScore + '%' : '-'}</div></div>
    <div class="stat-card"><div class="stat-label">ตัวชี้วัดทั้งหมด</div><div class="stat-value">${summary.totalKpis}</div></div>
    <div class="stat-card"><div class="stat-label">ผ่านเกณฑ์ (สีเขียว)</div><div class="stat-value text-green">${summary.statusCounts.green}</div></div>
    <div class="stat-card"><div class="stat-label">เฝ้าระวัง (สีเหลือง)</div><div class="stat-value text-amber">${summary.statusCounts.amber}</div></div>
    <div class="stat-card"><div class="stat-label">ต่ำกว่าเกณฑ์ (สีแดง)</div><div class="stat-value text-red">${summary.statusCounts.red}</div></div>
  `;

  if (departmentSummary.length === 0) {
    $('#dept-breakdown').innerHTML = `<p class="muted">ยังไม่มีข้อมูลแผนกในรอบเวลานี้</p>`;
  } else {
    $('#dept-breakdown').innerHTML = departmentSummary
      .map((d) => {
        const score = d.score ?? 0;
        const clamped = Math.min(Math.max(score, 0), 100);
        const fillClass = score >= 95 ? 'fill-green' : score >= 80 ? 'fill-amber' : 'fill-red';
        return `
          <div class="dept-card">
            <div class="dept-card-top">
              <strong>${esc(d.departmentName)}</strong>
              <span class="dept-score">${d.score !== null ? d.score + '%' : '-'}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${fillClass}" data-pct="${clamped}"></div>
            </div>
            <div class="muted text-sm">
              รวม ${d.totalKpis} รายการ • ผ่าน:${d.statusCounts.green} เฝ้าระวัง:${d.statusCounts.amber} ตกเกณฑ์:${d.statusCounts.red}
            </div>
          </div>`;
      })
      .join('');
  }

  $('#scorecards-body').innerHTML = scorecards
    .map((s) => {
      const pct = s.achievementPct !== null ? Math.min(Math.max(s.achievementPct, 0), 100) : 0;
      const fillClass =
        s.status === 'green' ? 'fill-green' : s.status === 'amber' ? 'fill-amber' : 'fill-red';
      const varianceStr =
        s.variance !== null ? `${s.variance > 0 ? '+' : ''}${fmtNum(s.variance)}` : '-';
      const statusText = STATUS_LABELS[s.status] || s.status;
      const openPlansBadge =
        s.openActionPlans > 0
          ? `<span class="badge badge-amber" title="มีแผนแก้ไขที่กำลังดำเนินการ">${s.openActionPlans} แผนแก้ไข</span>`
          : '';

      return `
      <tr>
        <td><strong>${esc(s.code)}</strong></td>
        <td>
          <div>${esc(s.name)}</div>
          ${s.latestNote ? `<div class="muted text-sm">${esc(s.latestNote)}</div>` : ''}
        </td>
        <td>${esc(s.departmentName || '-')}</td>
        <td>${fmtNum(s.target)} ${s.target !== null ? esc(s.unit) : ''}</td>
        <td>${fmtNum(s.actual)} ${s.actual !== null ? esc(s.unit) : ''}</td>
        <td>${varianceStr}</td>
        <td>
          <div><strong>${s.achievementPct !== null ? s.achievementPct + '%' : '-'}</strong></div>
          <div class="progress-track"><div class="progress-fill ${fillClass}" data-pct="${pct}"></div></div>
        </td>
        <td>
          <span class="badge badge-${esc(s.status)}">${esc(statusText)}</span>
          ${openPlansBadge}
        </td>
        <td>
          <div class="action-group">
            <button class="btn btn-ghost btn-sm" data-history-kpi="${esc(s.id)}">ดูแนวโน้ม</button>
            <button class="btn btn-warning btn-sm" data-open-action-kpi="${esc(s.id)}">+ แผนแก้ไข</button>
          </div>
        </td>
      </tr>`;
    })
    .join('');

  document.querySelectorAll('.progress-fill[data-pct]').forEach((el) => {
    el.style.width = `${el.dataset.pct}%`;
  });

  const liveText = $('#overview-live-text');
  if (liveText) {
    liveText.textContent = `อัปเดตอัตโนมัติ • ${new Date().toLocaleTimeString('th-TH')}`;
  }
}

async function loadActionPlans() {
  const status = $('#filter-action-status').value;
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const { actionPlans } = await api(`/api/kpis/action-plans${qs}`);

  if (actionPlans.length === 0) {
    $('#actions-body').innerHTML = `<tr><td colspan="6" class="muted">ยังไม่มีแผนแก้ไขในสถานะที่เลือก</td></tr>`;
    return;
  }

  $('#actions-body').innerHTML = actionPlans
    .map((ap) => {
      const planLabel = PLAN_STATUS_LABELS[ap.status] || ap.status;
      return `
      <tr>
        <td>
          <strong>${esc(ap.kpiCode)}</strong>
          <div class="muted text-sm">${esc(ap.periodKey)}</div>
        </td>
        <td>
          <div><strong>${esc(ap.title)}</strong></div>
          ${ap.rootCause ? `<div class="muted text-sm">สาเหตุ: ${esc(ap.rootCause)}</div>` : ''}
          <div class="text-sm">แนวทางแก้ไข: ${esc(ap.actionPlan)}</div>
        </td>
        <td>${esc(ap.ownerName || '-')}</td>
        <td>${esc(ap.dueDate || '-')}</td>
        <td><span class="badge badge-${esc(ap.status)}">${esc(planLabel)}</span></td>
        <td>
          <div class="action-group">
            ${ap.status !== 'in_progress' ? `<button class="btn btn-warning btn-sm" data-plan-id="${esc(ap.id)}" data-plan-status="in_progress">กำลังแก้ไข</button>` : ''}
            ${ap.status !== 'resolved' ? `<button class="btn btn-success btn-sm" data-plan-id="${esc(ap.id)}" data-plan-status="resolved">เสร็จสิ้น</button>` : ''}
          </div>
        </td>
      </tr>`;
    })
    .join('');
}

async function loadUsers() {
  try {
    const roleFilter = $('#filter-user-role').value;
    const qs = roleFilter ? `?role=${encodeURIComponent(roleFilter)}` : '';
    const { users } = await api(`/api/admin/users${qs}`);
    state.users = users;
    renderUsersTable();
  } catch (err) {
    $('#users-body').innerHTML = `<tr><td colspan="6" class="muted">${esc(err.message)} (เฉพาะผู้ดูแลระบบและผู้บริหาร)</td></tr>`;
  }
}

function renderUsersTable() {
  const keyword = ($('#search-user-input').value || '').trim().toLowerCase();
  const isAdmin = state.user && state.user.role === 'admin';

  const filtered = state.users.filter((u) => {
    if (!keyword) return true;
    return (
      u.fullName.toLowerCase().includes(keyword) ||
      u.username.toLowerCase().includes(keyword) ||
      (u.departmentName || '').toLowerCase().includes(keyword)
    );
  });

  if (filtered.length === 0) {
    $('#users-body').innerHTML = `<tr><td colspan="6" class="muted">ไม่พบรายชื่อผู้ใช้งาน</td></tr>`;
    return;
  }

  $('#users-body').innerHTML = filtered
    .map((u) => {
      const active = Boolean(u.isActive);
      const isSelf = state.user && state.user.id === u.id;
      const roleText = ROLE_LABELS[u.role] || u.role;
      return `
        <tr>
          <td>${esc(u.fullName)}</td>
          <td><code>${esc(u.username)}</code></td>
          <td><span class="badge badge-no_data">${esc(roleText)}</span></td>
          <td>${esc(u.departmentName || '-')}</td>
          <td>
            <span class="badge ${active ? 'badge-green' : 'badge-red'}">${active ? 'ปกติ' : 'ระงับบัญชี'}</span>
          </td>
          <td>
            ${
              isAdmin
                ? `<div class="action-group">
                    <button class="btn btn-ghost btn-sm" data-edit-user="${esc(u.id)}">แก้ไข / รหัสผ่าน</button>
                    ${
                      !isSelf
                        ? `<button class="btn ${active ? 'btn-danger' : 'btn-success'} btn-sm" data-toggle-user="${esc(u.id)}" data-next-active="${!active}">
                             ${active ? 'ระงับบัญชี' : 'เปิดใช้งาน'}
                           </button>`
                        : ''
                    }
                  </div>`
                : '<span class="muted">-</span>'
            }
          </td>
        </tr>`;
    })
    .join('');
}

function formatUptime(totalSeconds) {
  const sec = Number(totalSeconds) || 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h} ชั่วโมง ${m} นาที`;
  if (m > 0) return `${m} นาที ${s} วินาที`;
  return `${s} วินาที`;
}

function getActionBadgeClass(action) {
  const a = String(action || '').toUpperCase();
  if (a.includes('CREATE') || a.includes('IMPORT')) return 'badge-green';
  if (a.includes('DEACTIVATE') || a.includes('RESET')) return 'badge-red';
  if (a.includes('UPDATE') || a.includes('UPSERT') || a.includes('CHANGE')) return 'badge-amber';
  return 'badge-no_data';
}

function formatPayloadValue(key, value) {
  if (key === 'role') return ROLE_LABELS[value] || value;
  if (key === 'status') return PLAN_STATUS_LABELS[value] || STATUS_LABELS[value] || value;
  if (key === 'direction') return value === 'higher_is_better' ? 'มากยิ่งดี' : 'น้อยยิ่งดี';
  if (key === 'frequency') return FREQ_LABELS[value] || value;
  if (typeof value === 'boolean') return value ? 'เปิดใช้งาน' : 'ปิดใช้งาน';
  return value;
}

function formatPayloadChips(rawPayload) {
  let obj = rawPayload;
  if (typeof rawPayload === 'string') {
    try {
      obj = JSON.parse(rawPayload);
    } catch {
      return `<code>${esc(rawPayload)}</code>`;
    }
  }
  if (!obj || typeof obj !== 'object' || Object.keys(obj).length === 0) {
    return '<span class="muted">-</span>';
  }
  return `<div class="payload-chips">${Object.entries(obj)
    .map(([k, v]) => {
      const label = PAYLOAD_KEY_LABELS[k] || k;
      const val = formatPayloadValue(k, v);
      return `<span class="payload-chip"><strong>${esc(label)}:</strong> ${esc(val)}</span>`;
    })
    .join('')}</div>`;
}

function renderAuditTable() {
  const keyword = (($('#search-audit-input') && $('#search-audit-input').value) || '').trim().toLowerCase();
  const filtered = state.auditLogs.filter((l) => {
    if (!keyword) return true;
    const actor = (l.userName || l.username || 'ระบบ').toLowerCase();
    const actionTh = (ACTION_LABELS[l.action] || l.action || '').toLowerCase();
    const entityTh = (ENTITY_LABELS[l.entityType] || l.entityType || '').toLowerCase();
    return actor.includes(keyword) || actionTh.includes(keyword) || entityTh.includes(keyword);
  });

  if (filtered.length === 0) {
    $('#audit-body').innerHTML = `<tr><td colspan="5" class="muted">ไม่พบประวัติการทำรายการ</td></tr>`;
    return;
  }

  $('#audit-body').innerHTML = filtered
    .map((l) => {
      const actionTh = ACTION_LABELS[l.action] || l.action;
      const entityTh = ENTITY_LABELS[l.entityType] || l.entityType;
      return `
      <tr>
        <td>${esc(new Date(l.createdAt).toLocaleString('th-TH'))}</td>
        <td><strong>${esc(l.userName || l.username || 'ระบบ')}</strong></td>
        <td><span class="badge ${getActionBadgeClass(l.action)}">${esc(actionTh)}</span></td>
        <td><span class="badge badge-no_data">${esc(entityTh)}</span></td>
        <td>${formatPayloadChips(l.payload)}</td>
      </tr>`;
    })
    .join('');
}

async function loadSystemTab() {
  try {
    const entityType = $('#filter-audit-entity').value;
    const qs = new URLSearchParams({ limit: '50' });
    if (entityType) qs.set('entityType', entityType);

    const [statusData, logsData, devicesData] = await Promise.all([
      api('/api/admin/system-status'),
      api(`/api/admin/audit-logs?${qs.toString()}`),
      api('/api/admin/devices'),
    ]);

    state.auditLogs = logsData.auditLogs || [];
    const { stats, serverMachine = {} } = statusData;
    const engineLabel = statusData.dbEngine === 'postgres' ? 'PostgreSQL' : 'SQLite (ฐานข้อมูลในเครื่อง)';
    const dbStatusLabel = statusData.database === 'connected' ? 'เชื่อมต่อปกติ' : statusData.database;
    const lanIpsText = Array.isArray(serverMachine.lanIps) ? serverMachine.lanIps.join(', ') : '-';

    $('#system-health-list').innerHTML = `
      <div class="kv-row">
        <span class="muted">สถานะฐานข้อมูล / ชนิด</span>
        <span><span class="badge badge-green">${esc(dbStatusLabel)}</span> <strong>${esc(engineLabel)}</strong></span>
      </div>
      <div class="kv-row">
        <span class="muted">ชื่อเครื่องเซิร์ฟเวอร์</span>
        <strong>${esc(serverMachine.hostname || '-')}</strong>
      </div>
      <div class="kv-row">
        <span class="muted">เครือข่ายเครื่องเซิร์ฟเวอร์ (IP)</span>
        <code>${esc(lanIpsText)}</code>
      </div>
      <div class="kv-row">
        <span class="muted">ระบบปฏิบัติการเซิร์ฟเวอร์</span>
        <span>${esc(serverMachine.osPlatform || '-')}</span>
      </div>
      <div class="kv-row">
        <span class="muted">ตำแหน่งโฟลเดอร์ระบบ</span>
        <code>${esc(serverMachine.workingDir || '-')}</code>
      </div>
      <div class="kv-row">
        <span class="muted">ระยะเวลาทำงานต่อเนื่อง</span>
        <strong>${esc(formatUptime(statusData.uptimeSeconds))} (${esc(statusData.nodeVersion)})</strong>
      </div>
    `;

    $('#system-stats').innerHTML = `
      <div class="mini-stat">
        <div class="stat-label">ผู้ใช้งาน (ปกติ / ทั้งหมด)</div>
        <div class="mini-stat-value">${stats.activeUsers} <span class="muted text-sm">/ ${stats.totalUsers}</span></div>
      </div>
      <div class="mini-stat">
        <div class="stat-label">จำนวนแผนกในบริษัท</div>
        <div class="mini-stat-value">${stats.totalDepartments}</div>
      </div>
      <div class="mini-stat">
        <div class="stat-label">ตัวชี้วัดที่เปิดใช้งาน</div>
        <div class="mini-stat-value text-green">${stats.activeKpis}</div>
      </div>
      <div class="mini-stat">
        <div class="stat-label">ข้อมูลผลงานจริง / แผนแก้ไขคงค้าง</div>
        <div class="mini-stat-value">${stats.totalActualRecords} <span class="text-amber text-sm">(${stats.openActionPlans} แผน)</span></div>
      </div>
    `;

    const devices = devicesData.devices || [];
    if (devices.length === 0) {
      $('#devices-body').innerHTML = `<tr><td colspan="6" class="muted">ยังไม่มีข้อมูลอุปกรณ์ที่เชื่อมต่อ</td></tr>`;
    } else {
      $('#devices-body').innerHTML = devices
        .map((d) => {
          const roleTh = ROLE_LABELS[d.role] || d.role;
          const onlineBadge = d.isOnline
            ? `<span class="badge badge-green">● ออนไลน์</span>`
            : `<span class="badge badge-no_data">ออฟไลน์</span>`;
          const hasGps = d.latitude !== null && d.longitude !== null;
          const coordsText = hasGps
            ? `${Number(d.latitude).toFixed(5)}, ${Number(d.longitude).toFixed(5)}${
                d.accuracyMeters ? ` (±${Math.round(d.accuracyMeters)} ม.)` : ''
              }`
            : 'ยังไม่ได้ระบุพิกัด GPS';
          const mapLink = hasGps
            ? `<div><a class="map-link" href="https://www.google.com/maps?q=${encodeURIComponent(
                `${d.latitude},${d.longitude}`
              )}" target="_blank" rel="noopener noreferrer">เปิดดูบนแผนที่</a></div>`
            : '';

          return `
            <tr>
              <td>
                <strong>${esc(d.fullName)}</strong>
                <div class="muted text-sm">${esc(d.username)} • ${esc(roleTh)}</div>
              </td>
              <td>${onlineBadge}</td>
              <td>${esc(d.deviceInfo)}</td>
              <td>
                <code>${esc(d.ipAddress)}</code>
                <div class="muted text-sm">${esc(d.timezone || '-')}</div>
              </td>
              <td>
                ${d.locationNote ? `<div><strong>${esc(d.locationNote)}</strong></div>` : ''}
                <div class="text-sm ${hasGps ? '' : 'muted'}">${esc(coordsText)}</div>
                ${mapLink}
              </td>
              <td>${esc(new Date(d.lastSeenAt).toLocaleString('th-TH'))}</td>
            </tr>`;
        })
        .join('');
    }

    renderAuditTable();

    const sysLiveText = $('#system-live-text');
    if (sysLiveText) {
      sysLiveText.textContent = `อัปเดตอัตโนมัติ • ${new Date().toLocaleTimeString('th-TH')}`;
    }
  } catch (err) {
    showToast(err.message, true);
  }
}

function formatFileSize(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} ไบต์`;
  return `${(b / 1024).toFixed(1)} KB`;
}

async function loadBackups() {
  try {
    const { backups } = await api('/api/admin/backups');
    const isAdmin = state.user && state.user.role === 'admin';

    const liveEl = $('#backup-live-text');
    if (liveEl) {
      liveEl.textContent = `สำรองอัตโนมัติรายวัน • อัปเดต ${new Date().toLocaleTimeString('th-TH')}`;
    }

    if (!backups || backups.length === 0) {
      $('#backups-body').innerHTML = `<tr><td colspan="6" class="muted">ยังไม่มีจุดสำรองข้อมูลในระบบ</td></tr>`;
      return;
    }

    $('#backups-body').innerHTML = backups
      .map((b) => {
        const typeBadge =
          b.type === 'auto'
            ? `<span class="badge badge-no_data">อัตโนมัติรายวัน</span>`
            : `<span class="badge badge-green">สำรองด้วยตนเอง</span>`;
        const c = b.counts || {};
        const summaryText = `ผู้ใช้ ${c.users ?? 0} • ตัวชี้วัด ${c.kpis ?? 0} • ผลงานจริง ${c.kpiActuals ?? 0}`;

        return `
          <tr>
            <td><strong>${esc(new Date(b.createdAt).toLocaleString('th-TH'))}</strong></td>
            <td>${typeBadge}</td>
            <td>${esc(b.note || '-')}</td>
            <td class="text-sm muted">${esc(summaryText)}</td>
            <td><code>${esc(formatFileSize(b.sizeBytes))}</code></td>
            <td>
              ${
                isAdmin
                  ? `<div class="action-group">
                      <button class="btn btn-ghost btn-sm" data-download-backup="${esc(b.filename)}">ดาวน์โหลด</button>
                      <button class="btn btn-warning btn-sm" data-restore-backup="${esc(b.filename)}">กู้คืนข้อมูล</button>
                      <button class="btn btn-danger btn-sm" data-delete-backup="${esc(b.filename)}">ลบ</button>
                    </div>`
                  : '<span class="muted">เฉพาะผู้ดูแลระบบ</span>'
              }
            </td>
          </tr>`;
      })
      .join('');
  } catch (err) {
    $('#backups-body').innerHTML = `<tr><td colspan="6" class="muted">${esc(err.message)}</td></tr>`;
  }
}

async function openHistoryModal(kpiId) {
  try {
    const { kpi, history } = await api(`/api/kpis/${kpiId}/history`);
    $('#history-modal-title').textContent = `แนวโน้มย้อนหลัง: ${kpi.code} — ${kpi.name} (${kpi.unit})`;

    if (history.length === 0) {
      $('#history-chart').innerHTML = `<p class="muted">ยังไม่มีข้อมูลประวัติของตัวชี้วัดนี้</p>`;
      $('#history-table-body').innerHTML = '';
    } else {
      const maxVal = Math.max(
        1,
        ...history.flatMap((h) => [Number(h.target) || 0, Number(h.actual) || 0])
      );

      $('#history-chart').innerHTML = history
        .map((h) => {
          const tHeight = h.target !== null ? Math.max(4, Math.round((Number(h.target) / maxVal) * 115)) : 4;
          const aHeight = h.actual !== null ? Math.max(4, Math.round((Number(h.actual) / maxVal) * 115)) : 4;
          return `
            <div class="trend-col">
              <div class="trend-bars">
                <div class="bar bar-target" data-h="${tHeight}" title="เป้าหมาย: ${fmtNum(h.target)}"></div>
                <div class="bar bar-actual" data-h="${aHeight}" title="ผลงานจริง: ${fmtNum(h.actual)}"></div>
              </div>
              <span class="text-sm muted">${esc(h.periodKey)}</span>
            </div>`;
        })
        .join('');

      document.querySelectorAll('#history-chart .bar[data-h]').forEach((bar) => {
        bar.style.height = `${bar.dataset.h}px`;
      });

      $('#history-table-body').innerHTML = history
        .map((h) => {
          const srcLabel = SOURCE_LABELS[h.source] || h.source || '-';
          return `
          <tr>
            <td><strong>${esc(h.periodKey)}</strong></td>
            <td>${fmtNum(h.target)}</td>
            <td>${fmtNum(h.actual)}</td>
            <td>${esc(srcLabel)}</td>
            <td>${h.recordedAt ? esc(new Date(h.recordedAt).toLocaleString('th-TH')) : '-'}</td>
          </tr>`;
        })
        .join('');
    }

    $('#history-modal').hidden = false;
  } catch (err) {
    showToast(err.message, true);
  }
}

function openEditKpiModal(kpiId) {
  const kpi = state.kpis.find((k) => k.id === kpiId);
  if (!kpi) return;
  $('#edit-kpi-id').value = kpi.id;
  $('#edit-kpi-title').textContent = `แก้ไขตัวชี้วัด: ${kpi.code}`;
  $('#edit-kpi-name').value = kpi.name;
  $('#edit-kpi-unit').value = kpi.unit;
  $('#edit-kpi-weight').value = kpi.weight;
  $('#edit-kpi-direction').value = kpi.direction;
  $('#edit-kpi-frequency').value = kpi.frequency;
  $('#edit-kpi-green').value = kpi.greenThreshold;
  $('#edit-kpi-amber').value = kpi.amberThreshold;
  $('#edit-kpi-dept').value = kpi.departmentId || '';
  $('#edit-kpi-modal').hidden = false;
}

function openEditUserModal(userId) {
  const user = state.users.find((u) => u.id === userId);
  if (!user) return;
  $('#edit-user-id').value = user.id;
  $('#edit-user-title').textContent = `จัดการผู้ใช้งาน: ${user.username}`;
  $('#edit-user-fullname').value = user.fullName;
  $('#edit-user-role').value = user.role;
  $('#edit-user-dept').value = user.departmentId || '';
  $('#admin-new-pw').value = '';
  $('#edit-user-modal').hidden = false;
}

// การผูกเหตุการณ์ (Event Listeners)
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-error').hidden = true;
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: $('#login-username').value,
        password: $('#login-password').value,
      }),
    });
    state.token = data.token;
    localStorage.setItem('optiboard_token', data.token);
    $('#login-password').value = '';
    await initSession();
  } catch (err) {
    $('#login-error').textContent = err.message;
    $('#login-error').hidden = false;
  }
});

$('#logout-btn').addEventListener('click', logout);

$('#open-change-pw-btn').addEventListener('click', () => {
  $('#change-pw-form').reset();
  $('#change-pw-modal').hidden = false;
});

$('#change-pw-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword: $('#own-current-pw').value,
        newPassword: $('#own-new-pw').value,
      }),
    });
    $('#change-pw-modal').hidden = true;
    showToast('เปลี่ยนรหัสผ่านของคุณเรียบร้อยแล้ว');
  } catch (err) {
    showToast(err.message, true);
  }
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    $(`#${btn.dataset.closeModal}`).hidden = true;
  });
});

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const tab = btn.dataset.tab;
    switchTab(tab);

    if (tab === 'overview') await loadOverview();
    if (tab === 'kpis') await loadKpis();
    if (tab === 'actions') await Promise.all([loadKpis(), loadActionPlans()]);
    if (tab === 'org') await Promise.all([loadDepartments(), loadUsers()]);
    if (tab === 'backup') await loadBackups();
    if (tab === 'system') await loadSystemTab();
  });
});

$('#create-backup-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const note = $('#backup-note').value;
    await api('/api/admin/backups', {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
    $('#backup-note').value = '';
    showToast('สร้างจุดสำรองข้อมูลเรียบร้อยแล้ว');
    await loadBackups();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#upload-restore-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const file = $('#restore-file-input').files[0];
  if (!file) return;
  if (
    !window.confirm(
      'ยืนยันการกู้คืนข้อมูลจากไฟล์นี้หรือไม่? ข้อมูลปัจจุบันทั้งหมดจะถูกแทนที่ด้วยข้อมูลจากไฟล์สำรอง'
    )
  ) {
    return;
  }

  try {
    const rawText = await file.text();
    const snapshot = JSON.parse(rawText);
    await api('/api/admin/backups/restore-upload', {
      method: 'POST',
      body: JSON.stringify({ snapshot }),
    });
    $('#upload-restore-form').reset();
    showToast('กู้คืนข้อมูลจากไฟล์เรียบร้อยแล้ว');
    await Promise.all([loadDepartments(), loadKpis(), loadBackups()]);
  } catch (err) {
    showToast(`กู้คืนข้อมูลไม่สำเร็จ: ${err.message}`, true);
  }
});

$('#backups-body').addEventListener('click', async (e) => {
  const dlBtn = e.target.closest('[data-download-backup]');
  if (dlBtn) {
    const filename = dlBtn.dataset.downloadBackup;
    try {
      const res = await fetch(`/api/admin/backups/${encodeURIComponent(filename)}/download`, {
        headers: { Authorization: `Bearer ${state.token}` },
      });
      if (!res.ok) throw new Error('ไม่สามารถดาวน์โหลดไฟล์สำรองได้');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename.replace(/\.bak$/, '.json');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message, true);
    }
    return;
  }

  const restoreBtn = e.target.closest('[data-restore-backup]');
  if (restoreBtn) {
    const filename = restoreBtn.dataset.restoreBackup;
    if (
      !window.confirm(
        'ยืนยันการกู้คืนข้อมูลกลับไปยังจุดสำรองเวลานี้หรือไม่? ข้อมูลปัจจุบันจะถูกแทนที่ทั้งหมด'
      )
    ) {
      return;
    }
    try {
      await api(`/api/admin/backups/${encodeURIComponent(filename)}/restore`, {
        method: 'POST',
      });
      showToast('กู้คืนข้อมูลระบบสำเร็จแล้ว');
      await Promise.all([loadDepartments(), loadKpis(), loadBackups()]);
    } catch (err) {
      showToast(err.message, true);
    }
    return;
  }

  const delBtn = e.target.closest('[data-delete-backup]');
  if (delBtn) {
    const filename = delBtn.dataset.deleteBackup;
    if (!window.confirm('ยืนยันการลบไฟล์สำรองข้อมูลนี้หรือไม่?')) return;
    try {
      await api(`/api/admin/backups/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      });
      showToast('ลบไฟล์สำรองข้อมูลแล้ว');
      await loadBackups();
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

$('#filter-period').addEventListener('change', loadOverview);
$('#filter-department').addEventListener('change', loadOverview);
$('#filter-action-status').addEventListener('change', loadActionPlans);
$('#filter-audit-entity').addEventListener('change', loadSystemTab);
$('#search-audit-input').addEventListener('input', renderAuditTable);

$('#locate-my-device-btn').addEventListener('click', async () => {
  const note = ($('#my-location-note').value || '').trim() || undefined;
  if (!navigator.geolocation) {
    await sendHeartbeat({ locationNote: note });
    showToast('บันทึกจุดตั้งเครื่องแล้ว (เบราว์เซอร์นี้ไม่รองรับ GPS)');
    await loadSystemTab();
    return;
  }

  showToast('กำลังค้นหาพิกัดตำแหน่งเครื่องของคุณ...');
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      state.myCoords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracyMeters: pos.coords.accuracy,
      };
      await sendHeartbeat({
        ...state.myCoords,
        locationNote: note,
      });
      showToast('บันทึกพิกัดตำแหน่งเครื่องสำเร็จแล้ว');
      await loadSystemTab();
    },
    async () => {
      if (note) {
        await sendHeartbeat({ locationNote: note });
        showToast('บันทึกจุดตั้งเครื่องแล้ว (ไม่ได้รับอนุญาตให้เข้าถึงพิกัด GPS)', true);
        await loadSystemTab();
      } else {
        showToast('กรุณาอนุญาตการเข้าถึงตำแหน่งที่ตั้งบนเบราว์เซอร์ หรือพิมพ์ระบุจุดตั้งเครื่องแทน', true);
      }
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

$('#export-overview-csv-btn').addEventListener('click', () => {
  const period = $('#filter-period').value || '2026-12';
  downloadCsv(
    `รายงานสรุปผลตัวชี้วัด-${period}.csv`,
    ['รหัส', 'ชื่อตัวชี้วัด', 'แผนก', 'หน่วย', 'เป้าหมาย', 'ผลงานจริง', 'ส่วนต่าง', 'ผลสำเร็จ (%)', 'สถานะ'],
    state.scorecards.map((s) => [
      s.code,
      s.name,
      s.departmentName || '',
      s.unit,
      s.target ?? '',
      s.actual ?? '',
      s.variance ?? '',
      s.achievementPct ?? '',
      STATUS_LABELS[s.status] || s.status,
    ])
  );
});

$('#export-audit-csv-btn').addEventListener('click', () => {
  downloadCsv(
    `ประวัติการใช้งานระบบ.csv`,
    ['วัน-เวลา', 'ผู้ดำเนินการ', 'รายการที่ทำ', 'หมวดหมู่', 'รายละเอียด'],
    state.auditLogs.map((l) => [
      new Date(l.createdAt).toLocaleString('th-TH'),
      l.userName || l.username || 'ระบบ',
      ACTION_LABELS[l.action] || l.action,
      ENTITY_LABELS[l.entityType] || l.entityType,
      typeof l.payload === 'string' ? l.payload : JSON.stringify(l.payload),
    ])
  );
});

$('#scorecards-body').addEventListener('click', async (e) => {
  const histBtn = e.target.closest('[data-history-kpi]');
  if (histBtn) {
    await openHistoryModal(histBtn.dataset.historyKpi);
    return;
  }
  const actBtn = e.target.closest('[data-open-action-kpi]');
  if (actBtn) {
    switchTab('actions');
    await Promise.all([loadKpis(), loadActionPlans()]);
    $('#action-kpi-id').value = actBtn.dataset.openActionKpi;
    $('#action-period').value = $('#filter-period').value || '2026-12';
    $('#action-title').focus();
  }
});

$('#create-kpi-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/kpis', {
      method: 'POST',
      body: JSON.stringify({
        code: $('#kpi-code').value,
        name: $('#kpi-name').value,
        unit: $('#kpi-unit').value,
        weight: Number($('#kpi-weight').value),
        direction: $('#kpi-direction').value,
        frequency: $('#kpi-frequency').value,
        greenThreshold: Number($('#kpi-green').value),
        amberThreshold: Number($('#kpi-amber').value),
        departmentId: $('#kpi-dept').value || null,
      }),
    });
    e.target.reset();
    showToast('สร้างตัวชี้วัดใหม่สำเร็จ');
    await loadKpis();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#edit-kpi-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const id = $('#edit-kpi-id').value;
    await api(`/api/kpis/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: $('#edit-kpi-name').value,
        unit: $('#edit-kpi-unit').value,
        weight: Number($('#edit-kpi-weight').value),
        direction: $('#edit-kpi-direction').value,
        frequency: $('#edit-kpi-frequency').value,
        greenThreshold: Number($('#edit-kpi-green').value),
        amberThreshold: Number($('#edit-kpi-amber').value),
        departmentId: $('#edit-kpi-dept').value || null,
      }),
    });
    $('#edit-kpi-modal').hidden = true;
    showToast('บันทึกการแก้ไขตัวชี้วัดเรียบร้อยแล้ว');
    await loadKpis();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#upsert-target-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const kpiId = $('#target-kpi-id').value;
    await api(`/api/kpis/${kpiId}/target`, {
      method: 'PUT',
      body: JSON.stringify({
        periodKey: $('#target-period').value,
        targetValue: Number($('#target-value').value),
      }),
    });
    $('#target-value').value = '';
    showToast('บันทึกค่าเป้าหมายสำเร็จ');
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#record-actual-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const kpiId = $('#actual-kpi-id').value;
    await api(`/api/kpis/${kpiId}/actuals`, {
      method: 'POST',
      body: JSON.stringify({
        periodKey: $('#actual-period').value,
        actualValue: Number($('#actual-value').value),
        note: $('#actual-note').value || undefined,
      }),
    });
    $('#actual-value').value = '';
    $('#actual-note').value = '';
    showToast('บันทึกผลงานจริงสำเร็จ');
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#fill-sample-csv-btn').addEventListener('click', () => {
  $('#bulk-csv-text').value = [
    'REV-MRR,2026-12,5750000,อัปเดตยอดปิดปีจากระบบบัญชี',
    'CUST-CHURN,2026-12,1.9,แคมเปญรักษาลูกค้าได้ผลดี',
    'OPS-SLA,2026-12,98.2,เพิ่มรถขนส่งช่วงเทศกาลแล้ว',
  ].join('\n');
});

$('#csv-file-input').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text();
  $('#bulk-csv-text').value = text.trim();
});

$('#bulk-import-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = ($('#bulk-csv-text').value || '').trim();
  if (!raw) {
    showToast('กรุณาวางข้อมูลหรือเลือกไฟล์ CSV ก่อนนำเข้า', true);
    return;
  }

  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rows = [];

  for (const line of lines) {
    const parts = line.split(',').map((p) => p.trim());
    if (
      parts[0].toLowerCase() === 'kpi_code' ||
      parts[0].toLowerCase() === 'code' ||
      parts[0] === 'รหัสตัวชี้วัด'
    ) {
      continue;
    }
    const val = Number(parts[2]);
    if (!parts[0] || !parts[1] || Number.isNaN(val)) {
      showToast(`รูปแบบบรรทัดไม่ถูกต้อง: ${line}`, true);
      return;
    }
    rows.push({
      kpiCode: parts[0],
      periodKey: parts[1],
      actualValue: val,
      note: parts.slice(3).join(', ') || undefined,
      source: 'csv_import',
    });
  }

  try {
    const res = await api('/api/kpis/import-actuals', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    });
    $('#import-result-msg').textContent = `นำเข้าสำเร็จ ${res.importedCount} รายการ | ข้ามหรือไม่พบรหัส ${res.errorCount} รายการ`;
    showToast(`นำเข้าข้อมูลสำเร็จ ${res.importedCount} รายการ`);
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#search-kpi-input').addEventListener('input', renderKpisTable);
$('#show-inactive-kpis').addEventListener('change', loadKpis);

$('#kpis-body').addEventListener('click', async (e) => {
  const histBtn = e.target.closest('[data-history-kpi]');
  if (histBtn) {
    await openHistoryModal(histBtn.dataset.historyKpi);
    return;
  }
  const editBtn = e.target.closest('[data-edit-kpi]');
  if (editBtn) {
    openEditKpiModal(editBtn.dataset.editKpi);
    return;
  }
  const delBtn = e.target.closest('[data-delete-kpi]');
  if (delBtn) {
    try {
      await api(`/api/kpis/${delBtn.dataset.deleteKpi}`, { method: 'DELETE' });
      showToast('ปิดใช้งานตัวชี้วัดแล้ว');
      await loadKpis();
    } catch (err) {
      showToast(err.message, true);
    }
    return;
  }
  const restoreBtn = e.target.closest('[data-restore-kpi]');
  if (restoreBtn) {
    try {
      await api(`/api/kpis/${restoreBtn.dataset.restoreKpi}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: true }),
      });
      showToast('เปิดใช้งานตัวชี้วัดอีกครั้งแล้ว');
      await loadKpis();
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

$('#create-action-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const kpiId = $('#action-kpi-id').value;
    await api(`/api/kpis/${kpiId}/action-plans`, {
      method: 'POST',
      body: JSON.stringify({
        periodKey: $('#action-period').value,
        title: $('#action-title').value,
        rootCause: $('#action-root-cause').value || undefined,
        actionPlan: $('#action-detail').value,
        dueDate: $('#action-due-date').value || undefined,
      }),
    });
    $('#action-title').value = '';
    $('#action-root-cause').value = '';
    $('#action-detail').value = '';
    showToast('บันทึกแผนแก้ไขสำเร็จ');
    await loadActionPlans();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#actions-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-plan-id]');
  if (!btn) return;
  try {
    await api(`/api/kpis/action-plans/${btn.dataset.planId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: btn.dataset.planStatus }),
    });
    showToast('อัปเดตสถานะแผนแก้ไขเรียบร้อย');
    await loadActionPlans();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#create-dept-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/departments', {
      method: 'POST',
      body: JSON.stringify({
        code: $('#dept-code').value,
        name: $('#dept-name').value,
        parentId: $('#dept-parent').value || null,
      }),
    });
    e.target.reset();
    showToast('เพิ่มแผนกใหม่สำเร็จ');
    await loadDepartments();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#departments-body').addEventListener('click', async (e) => {
  const renameBtn = e.target.closest('[data-rename-dept]');
  if (renameBtn) {
    const newName = window.prompt('ระบุชื่อแผนกใหม่:', renameBtn.dataset.currentName || '');
    if (!newName || newName.trim().length < 2) return;
    try {
      await api(`/api/departments/${renameBtn.dataset.renameDept}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: newName.trim() }),
      });
      showToast('แก้ไขชื่อแผนกเรียบร้อย');
      await loadDepartments();
    } catch (err) {
      showToast(err.message, true);
    }
    return;
  }

  const delBtn = e.target.closest('[data-delete-dept]');
  if (delBtn) {
    if (!window.confirm('ยืนยันการลบแผนกนี้หรือไม่?')) return;
    try {
      await api(`/api/departments/${delBtn.dataset.deleteDept}`, { method: 'DELETE' });
      showToast('ลบแผนกเรียบร้อยแล้ว');
      await loadDepartments();
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

$('#create-user-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        fullName: $('#user-fullname').value,
        username: $('#user-username').value,
        password: $('#user-password').value,
        role: $('#user-role').value,
        departmentId: $('#user-dept').value || null,
      }),
    });
    e.target.reset();
    showToast('สร้างบัญชีผู้ใช้งานสำเร็จ');
    await loadUsers();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#search-user-input').addEventListener('input', renderUsersTable);
$('#filter-user-role').addEventListener('change', loadUsers);

$('#users-body').addEventListener('click', async (e) => {
  const editBtn = e.target.closest('[data-edit-user]');
  if (editBtn) {
    openEditUserModal(editBtn.dataset.editUser);
    return;
  }

  const toggleBtn = e.target.closest('[data-toggle-user]');
  if (toggleBtn) {
    const nextActive = toggleBtn.dataset.nextActive === 'true';
    try {
      await api(`/api/admin/users/${toggleBtn.dataset.toggleUser}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      showToast(nextActive ? 'เปิดใช้งานบัญชีแล้ว' : 'ระงับการใช้งานบัญชีแล้ว');
      await loadUsers();
    } catch (err) {
      showToast(err.message, true);
    }
  }
});

$('#edit-user-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const id = $('#edit-user-id').value;
    await api(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        fullName: $('#edit-user-fullname').value,
        role: $('#edit-user-role').value,
        departmentId: $('#edit-user-dept').value || null,
      }),
    });
    $('#edit-user-modal').hidden = true;
    showToast('บันทึกข้อมูลผู้ใช้งานเรียบร้อย');
    await loadUsers();
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#admin-reset-pw-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const id = $('#edit-user-id').value;
    await api(`/api/admin/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword: $('#admin-new-pw').value }),
    });
    $('#admin-new-pw').value = '';
    $('#edit-user-modal').hidden = true;
    showToast('รีเซ็ตรหัสผ่านให้ผู้ใช้งานเรียบร้อยแล้ว');
  } catch (err) {
    showToast(err.message, true);
  }
});

const savedAdminTheme = localStorage.getItem('optiboard_admin_theme');
document.documentElement.setAttribute(
  'data-theme',
  savedAdminTheme === 'light' || savedAdminTheme === 'dark' ? savedAdminTheme : 'dark'
);

const adminThemeBtn = $('#admin-theme-toggle');
if (adminThemeBtn) {
  adminThemeBtn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('optiboard_admin_theme', next);
  });
}

initSession();
