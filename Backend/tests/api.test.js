import fs from 'node:fs';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_PATH = './test-api.db';
process.env.BACKUP_DIR = './test-backups';

const { createApp } = await import('../src/app.js');
const { pool } = await import('../src/config/db.js');

describe('Backoffice & Executive API Integration', () => {
  let server;
  let baseUrl;
  let adminToken;

  before(async () => {
    if (fs.existsSync('./test-api.db')) {
      fs.unlinkSync('./test-api.db');
    }
    if (fs.existsSync('./test-backups')) {
      fs.rmSync('./test-backups', { recursive: true, force: true });
    }
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
    if (fs.existsSync('./test-api.db')) {
      fs.unlinkSync('./test-api.db');
    }
    if (fs.existsSync('./test-backups')) {
      fs.rmSync('./test-backups', { recursive: true, force: true });
    }
  });

  it('logs in as seeded admin and returns JWT', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'Password123!' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token);
    assert.equal(data.user.role, 'admin');
    adminToken = data.token;
  });

  it('returns executive dashboard with departmentSummary and scorecards', async () => {
    const res = await fetch(`${baseUrl}/api/dashboard/executive?period=2026-12`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.departmentSummary));
    assert.ok(data.departmentSummary.length > 0);
    assert.equal(data.scorecards.length, 5);
  });

  it('supports bulk importing KPI actuals and listing action plans', async () => {
    const importRes = await fetch(`${baseUrl}/api/kpis/import-actuals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        rows: [
          { kpiCode: 'OPS-SLA', periodKey: '2026-12', actualValue: 98.5, note: 'Updated SLA' },
          { kpiCode: 'UNKNOWN-CODE', periodKey: '2026-12', actualValue: 10 },
        ],
      }),
    });
    assert.equal(importRes.status, 201);
    const importData = await importRes.json();
    assert.equal(importData.importedCount, 1);
    assert.equal(importData.errorCount, 1);

    const kpisRes = await fetch(`${baseUrl}/api/kpis`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const { kpis } = await kpisRes.json();
    const firstKpiId = kpis[0].id;

    const createPlanRes = await fetch(`${baseUrl}/api/kpis/${firstKpiId}/action-plans`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        periodKey: '2026-12',
        title: 'Improve Q4 renewals',
        rootCause: 'Delayed follow-up',
        actionPlan: 'Weekly account review',
      }),
    });
    assert.equal(createPlanRes.status, 201);

    const listPlansRes = await fetch(`${baseUrl}/api/kpis/action-plans`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listPlansRes.status, 200);
    const { actionPlans } = await listPlansRes.json();
    assert.equal(actionPlans.length, 1);
    assert.equal(actionPlans[0].title, 'Improve Q4 renewals');
  });

  it('allows admin to update user role/department via PATCH /api/admin/users/:id', async () => {
    const usersRes = await fetch(`${baseUrl}/api/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const { users } = await usersRes.json();
    const targetUser = users.find((u) => u.username === 'EMP003');
    assert.ok(targetUser);

    const patchRes = await fetch(`${baseUrl}/api/admin/users/${targetUser.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        role: 'manager',
        departmentId: '11111111-1111-1111-1111-111111111111',
      }),
    });
    assert.equal(patchRes.status, 200);
    const { user } = await patchRes.json();
    assert.equal(user.username, 'EMP003');
    assert.equal(user.role, 'manager');
  });

  it('creates, downloads, restores, and deletes system backups', async () => {
    const createRes = await fetch(`${baseUrl}/api/admin/backups`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ note: 'ก่อนปิดใช้งานตัวชี้วัด' }),
    });
    assert.equal(createRes.status, 201);
    const { backup } = await createRes.json();
    assert.ok(backup.filename.endsWith('.bak'));
    assert.equal(backup.counts.kpis, 5);

    const kpisBefore = await (
      await fetch(`${baseUrl}/api/kpis`, { headers: { Authorization: `Bearer ${adminToken}` } })
    ).json();
    assert.equal(kpisBefore.kpis.length, 5);

    await fetch(`${baseUrl}/api/kpis/${kpisBefore.kpis[0].id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    const kpisMid = await (
      await fetch(`${baseUrl}/api/kpis`, { headers: { Authorization: `Bearer ${adminToken}` } })
    ).json();
    assert.equal(kpisMid.kpis.length, 4);

    const dlRes = await fetch(`${baseUrl}/api/admin/backups/${backup.filename}/download`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dlRes.status, 200);
    const downloadedJson = await dlRes.json();
    assert.equal(downloadedJson.tables.kpis.length, 5);

    const restoreRes = await fetch(`${baseUrl}/api/admin/backups/${backup.filename}/restore`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(restoreRes.status, 200);

    const kpisAfter = await (
      await fetch(`${baseUrl}/api/kpis`, { headers: { Authorization: `Bearer ${adminToken}` } })
    ).json();
    assert.equal(kpisAfter.kpis.length, 5);

    const delRes = await fetch(`${baseUrl}/api/admin/backups/${backup.filename}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
  });

  it('tracks client device location heartbeat and exposes serverMachine info', async () => {
    const hbRes = await fetch(`${baseUrl}/api/auth/heartbeat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        timezone: 'Asia/Bangkok',
        latitude: 13.7563,
        longitude: 100.5018,
        accuracyMeters: 12.5,
        locationNote: 'ชั้น 3 ห้องไอที',
      }),
    });
    assert.equal(hbRes.status, 200);

    const statusRes = await fetch(`${baseUrl}/api/admin/system-status`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(statusRes.status, 200);
    const statusData = await statusRes.json();
    assert.ok(statusData.serverMachine.hostname);
    assert.ok(Array.isArray(statusData.serverMachine.lanIps));

    const devRes = await fetch(`${baseUrl}/api/admin/devices`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(devRes.status, 200);
    const { devices } = await devRes.json();
    assert.equal(devices.length, 1);
    assert.equal(devices[0].isOnline, true);
    assert.equal(devices[0].locationNote, 'ชั้น 3 ห้องไอที');
    assert.equal(devices[0].latitude, 13.7563);
    assert.ok(devices[0].deviceInfo.includes('Windows 10/11'));
  });

  it('serves distinct React Frontend Portal at / and Backoffice Console at /admin', async () => {
    const portalRes = await fetch(`${baseUrl}/`);
    assert.equal(portalRes.status, 200);
    const portalHtml = await portalRes.text();
    assert.ok(portalHtml.includes('id="root"'));

    const adminRes = await fetch(`${baseUrl}/admin/`);
    assert.equal(adminRes.status, 200);
    const adminHtml = await adminRes.text();
    assert.ok(adminHtml.includes('/admin/app.js'));
  });
});
