const state = {
  token: localStorage.getItem('optiboard_token'),
  user: null,
  departments: [],
  kpis: [],
};

const $ = (selector) => document.querySelector(selector);

function showToast(message, isError = false) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.style.borderColor = isError ? 'var(--red)' : 'var(--green)';
  toast.hidden = false;
  setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && state.token) {
      logout();
    }
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

function logout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('optiboard_token');
  $('#app-view').hidden = true;
  $('#login-view').hidden = false;
}

async function initSession() {
  if (!state.token) return;
  try {
    state.user = await api('/api/auth/me');
    $('#login-view').hidden = true;
    $('#app-view').hidden = false;
    $('#user-badge').textContent = `${state.user.fullName} (${state.user.role})`;
    await Promise.all([loadDepartments(), loadKpis()]);
    await loadOverview();
  } catch {
    logout();
  }
}

async function loadDepartments() {
  const { departments } = await api('/api/departments');
  state.departments = departments;

  const optionsHtml = `<option value="">-- เลือกแผนก --</option>` +
    departments.map((d) => `<option value="${d.id}">${d.code} - ${d.name}</option>`).join('');

  $('#filter-department').innerHTML = `<option value="">ทุกแผนก</option>` +
    departments.map((d) => `<option value="${d.id}">${d.name}</option>`).join('');
  $('#kpi-dept').innerHTML = optionsHtml;
  $('#user-dept').innerHTML = optionsHtml;

  $('#departments-list').innerHTML = departments
    .map((d) => `<li><span><strong>${d.code}</strong> — ${d.name}</span></li>`)
    .join('');
}

async function loadKpis() {
  const { kpis } = await api('/api/kpis');
  state.kpis = kpis;

  const kpiOptions = kpis
    .map((k) => `<option value="${k.id}">${k.code} — ${k.name}</option>`)
    .join('');
  $('#target-kpi-id').innerHTML = kpiOptions;
  $('#actual-kpi-id').innerHTML = kpiOptions;

  $('#kpis-body').innerHTML = kpis
    .map(
      (k) => `
      <tr>
        <td><strong>${k.code}</strong></td>
        <td>${k.name} (${k.unit})</td>
        <td>${k.departmentName || '-'}</td>
        <td>${k.direction === 'higher_is_better' ? 'ยิ่งมากยิ่งดี' : 'ยิ่งน้อยยิ่งดี'}</td>
        <td>${k.weight}</td>
        <td><button class="btn btn-danger" data-delete-kpi="${k.id}">ปิดใช้งาน</button></td>
      </tr>`
    )
    .join('');
}

async function loadOverview() {
  const period = $('#filter-period').value || '2026-12';
  const deptId = $('#filter-department').value;
  const qs = new URLSearchParams({ period });
  if (deptId) qs.set('departmentId', deptId);

  const data = await api(`/api/dashboard/executive?${qs.toString()}`);
  const { summary, scorecards } = data;

  $('#overview-stats').innerHTML = `
    <div class="stat-card"><div class="stat-label">คะแนนรวมถ่วงน้ำหนัก</div><div class="stat-value">${summary.overallScore ?? '-'}%</div></div>
    <div class="stat-card"><div class="stat-label">KPI ทั้งหมด</div><div class="stat-value">${summary.totalKpis}</div></div>
    <div class="stat-card"><div class="stat-label">ผ่านเป้า (Green)</div><div class="stat-value" style="color:var(--green)">${summary.statusCounts.green}</div></div>
    <div class="stat-card"><div class="stat-label">เฝ้าระวัง (Amber)</div><div class="stat-value" style="color:var(--amber)">${summary.statusCounts.amber}</div></div>
    <div class="stat-card"><div class="stat-label">ต่ำกว่าเกณฑ์ (Red)</div><div class="stat-value" style="color:var(--red)">${summary.statusCounts.red}</div></div>
  `;

  $('#scorecards-body').innerHTML = scorecards
    .map(
      (s) => `
      <tr>
        <td><strong>${s.code}</strong></td>
        <td>${s.name}</td>
        <td>${s.departmentName || '-'}</td>
        <td>${s.target ?? '-'} ${s.target !== null ? s.unit : ''}</td>
        <td>${s.actual ?? '-'} ${s.actual !== null ? s.unit : ''}</td>
        <td>${s.achievementPct !== null ? s.achievementPct + '%' : '-'}</td>
        <td><span class="badge badge-${s.status}">${s.status}</span></td>
      </tr>`
    )
    .join('');
}

async function loadUsers() {
  try {
    const { users } = await api('/api/admin/users');
    $('#users-body').innerHTML = users
      .map(
        (u) => `
        <tr>
          <td>${u.fullName}</td>
          <td><code>${u.username}</code></td>
          <td><span class="badge badge-no_data">${u.role}</span></td>
          <td>${u.departmentName || '-'}</td>
          <td>${u.isActive ? 'Active' : 'Disabled'}</td>
        </tr>`
      )
      .join('');
  } catch (err) {
    $('#users-body').innerHTML = `<tr><td colspan="5" class="muted">${err.message}</td></tr>`;
  }
}

async function loadSystemTab() {
  try {
    const [statusData, logsData] = await Promise.all([
      api('/api/admin/system-status'),
      api('/api/admin/audit-logs?limit=20'),
    ]);

    const { stats } = statusData;
    $('#system-stats').innerHTML = `
      <div class="stat-card"><div class="stat-label">Database</div><div class="stat-value" style="color:var(--green)">${statusData.database}</div></div>
      <div class="stat-card"><div class="stat-label">Active Users</div><div class="stat-value">${stats.activeUsers} / ${stats.totalUsers}</div></div>
      <div class="stat-card"><div class="stat-label">Active KPIs</div><div class="stat-value">${stats.activeKpis}</div></div>
      <div class="stat-card"><div class="stat-label">Actual Records</div><div class="stat-value">${stats.totalActualRecords}</div></div>
      <div class="stat-card"><div class="stat-label">Open Action Plans</div><div class="stat-value">${stats.openActionPlans}</div></div>
    `;

    $('#audit-body').innerHTML = logsData.auditLogs
      .map(
        (l) => `
        <tr>
          <td>${new Date(l.createdAt).toLocaleString('th-TH')}</td>
          <td>${l.userName || l.username || 'System'}</td>
          <td><strong>${l.action}</strong></td>
          <td>${l.entityType}</td>
          <td><code>${JSON.stringify(l.payload)}</code></td>
        </tr>`
      )
      .join('');
  } catch (err) {
    showToast(err.message, true);
  }
}

// Event Listeners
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
    await initSession();
  } catch (err) {
    $('#login-error').textContent = err.message;
    $('#login-error').hidden = false;
  }
});

$('#logout-btn').addEventListener('click', logout);

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', async () => {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    $(`#tab-${tab}`).classList.add('active');

    if (tab === 'overview') await loadOverview();
    if (tab === 'kpis') await loadKpis();
    if (tab === 'org') await Promise.all([loadDepartments(), loadUsers()]);
    if (tab === 'system') await loadSystemTab();
  });
});

$('#refresh-overview-btn').addEventListener('click', loadOverview);
$('#refresh-system-btn').addEventListener('click', loadSystemTab);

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
        departmentId: $('#kpi-dept').value || null,
      }),
    });
    e.target.reset();
    showToast('สร้าง KPI สำเร็จ');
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
    showToast('บันทึก Target สำเร็จ');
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
    showToast('บันทึกผล Actual สำเร็จ');
  } catch (err) {
    showToast(err.message, true);
  }
});

$('#kpis-body').addEventListener('click', async (e) => {
  const kpiId = e.target.dataset.deleteKpi;
  if (!kpiId) return;
  try {
    await api(`/api/kpis/${kpiId}`, { method: 'DELETE' });
    showToast('ปิดใช้งาน KPI แล้ว');
    await loadKpis();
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
      }),
    });
    e.target.reset();
    showToast('เพิ่มแผนกสำเร็จ');
    await loadDepartments();
  } catch (err) {
    showToast(err.message, true);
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
    showToast('สร้างผู้ใช้สำเร็จ');
    await loadUsers();
  } catch (err) {
    showToast(err.message, true);
  }
});

initSession();
