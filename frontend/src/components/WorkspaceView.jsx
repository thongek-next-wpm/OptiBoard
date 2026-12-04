import { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import { PLAN_TH } from '../utils/formatters.js';

export default function WorkspaceView({
  user,
  defaultPeriod,
  kpis,
  actionPlans,
  onDataMutated,
  onNotify,
}) {
  const [selectedKpiId, setSelectedKpiId] = useState('');
  const [actualPeriod, setActualPeriod] = useState(defaultPeriod);
  const [actualVal, setActualVal] = useState('');
  const [actualNote, setActualNote] = useState('');

  const [planKpiId, setPlanKpiId] = useState('');
  const [planPeriod, setPlanPeriod] = useState(defaultPeriod);
  const [planDue, setPlanDue] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [planDetail, setPlanDetail] = useState('');
  const [planFilter, setPlanFilter] = useState('all');

  useEffect(() => {
    setActualPeriod(defaultPeriod);
    setPlanPeriod(defaultPeriod);
  }, [defaultPeriod]);

  useEffect(() => {
    if (kpis.length > 0) {
      if (!selectedKpiId) setSelectedKpiId(kpis[0].id);
      if (!planKpiId) setPlanKpiId(kpis[0].id);
    }
  }, [kpis, selectedKpiId, planKpiId]);

  const canManagePlans = user && ['admin', 'executive', 'manager'].includes(user.role);

  async function handleSubmitActual(e) {
    e.preventDefault();
    try {
      await apiRequest(`/api/kpis/${selectedKpiId}/actuals`, {
        method: 'POST',
        body: JSON.stringify({
          periodKey: actualPeriod,
          actualValue: Number(actualVal),
          note: actualNote || undefined,
        }),
      });
      setActualVal('');
      setActualNote('');
      onNotify('บันทึกตัวเลขผลงานเข้าสู่กระดานเรียบร้อยแล้ว');
      onDataMutated();
    } catch (err) {
      onNotify(err.message);
    }
  }

  async function handleSubmitPlan(e) {
    e.preventDefault();
    try {
      await apiRequest(`/api/kpis/${planKpiId}/action-plans`, {
        method: 'POST',
        body: JSON.stringify({
          periodKey: planPeriod,
          title: planTitle,
          actionPlan: planDetail,
          dueDate: planDue || undefined,
        }),
      });
      setPlanTitle('');
      setPlanDetail('');
      onNotify('บันทึกแผนการแก้ไขเรียบร้อยแล้ว');
      onDataMutated();
    } catch (err) {
      onNotify(err.message);
    }
  }

  async function handleResolvePlan(planId) {
    try {
      await apiRequest(`/api/kpis/action-plans/${planId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'resolved' }),
      });
      onNotify('อัปเดตสถานะเป็นแก้ไขสำเร็จแล้ว');
      onDataMutated();
    } catch (err) {
      onNotify(err.message);
    }
  }

  const visiblePlans = (actionPlans || []).filter(
    (ap) => planFilter === 'all' || ap.status === planFilter
  );

  return (
    <section className="portal-view">
      <div className="workspace-grid">
        <div className="white-panel">
          <h2>อัปเดตตัวเลขผลงานจริงประจำรอบ</h2>
          <p className="panel-sub">
            สำหรับหัวหน้าแผนกและผู้รับผิดชอบตัวชี้วัด ส่งค่าผลงานล่าสุดเข้าสู่กระดาน
          </p>
          <form onSubmit={handleSubmitActual} className="form-stack">
            <label className="field-label">
              เลือกตัวชี้วัดที่ต้องการอัปเดต
              <select
                value={selectedKpiId}
                onChange={(e) => setSelectedKpiId(e.target.value)}
                required
              >
                {kpis.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name} ({k.unit}) — {k.departmentName || 'ส่วนกลาง'}
                  </option>
                ))}
              </select>
            </label>
            <div className="two-col">
              <label className="field-label">
                รอบเดือน
                <input
                  type="month"
                  value={actualPeriod}
                  onChange={(e) => setActualPeriod(e.target.value)}
                  required
                />
              </label>
              <label className="field-label">
                ค่าผลงานที่ทำได้จริง
                <input
                  type="number"
                  step="any"
                  value={actualVal}
                  onChange={(e) => setActualVal(e.target.value)}
                  placeholder="กรอกตัวเลข"
                  required
                />
              </label>
            </div>
            <label className="field-label">
              คำอธิบายสั้น ๆ ประกอบตัวเลข (เพื่อให้ผู้บริหารเข้าใจบริบท)
              <input
                type="text"
                value={actualNote}
                onChange={(e) => setActualNote(e.target.value)}
                placeholder="เช่น ปิดสัญญาลูกค้าใหม่เพิ่ม 3 ราย"
              />
            </label>
            <button type="submit" className="p-btn p-btn-primary">
              ส่งข้อมูลผลงานเข้าสู่ระบบ
            </button>
          </form>
        </div>

        {canManagePlans && (
          <div className="white-panel">
            <h2>แจ้งแผนการปรับปรุงแก้ไข (เมื่อตัวชี้วัดต่ำกว่าเป้า)</h2>
            <p className="panel-sub">
              ระบุสาเหตุและแนวทางแก้ไขเพื่อให้ทีมงานและผู้บริหารติดตามร่วมกัน
            </p>
            <form onSubmit={handleSubmitPlan} className="form-stack">
              <label className="field-label">
                ตัวชี้วัดที่ต้องการวางแผนแก้ไข
                <select
                  value={planKpiId}
                  onChange={(e) => setPlanKpiId(e.target.value)}
                  required
                >
                  {kpis.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name} ({k.unit}) — {k.departmentName || 'ส่วนกลาง'}
                    </option>
                  ))}
                </select>
              </label>
              <div className="two-col">
                <label className="field-label">
                  รอบเดือน
                  <input
                    type="month"
                    value={planPeriod}
                    onChange={(e) => setPlanPeriod(e.target.value)}
                    required
                  />
                </label>
                <label className="field-label">
                  วันที่คาดว่าจะแก้ไขสำเร็จ
                  <input
                    type="date"
                    value={planDue}
                    onChange={(e) => setPlanDue(e.target.value)}
                  />
                </label>
              </div>
              <label className="field-label">
                ประเด็นปัญหาที่พบ
                <input
                  type="text"
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="เช่น ยอดส่งมอบสินค้าล่าช้ากว่ากำหนด"
                  required
                />
              </label>
              <label className="field-label">
                แนวทางที่จะดำเนินการแก้ไข
                <textarea
                  rows={3}
                  value={planDetail}
                  onChange={(e) => setPlanDetail(e.target.value)}
                  placeholder="อธิบายสิ่งที่ทีมกำลังลงมือแก้ไข..."
                  required
                />
              </label>
              <button type="submit" className="p-btn p-btn-primary">
                บันทึกแผนการดำเนินงาน
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="white-panel">
        <div className="section-heading" style={{ marginBottom: '16px' }}>
          <div>
            <h2>กระดานติดตามแผนการแก้ไขทั้งหมด</h2>
            <p>แสดงความคืบหน้าของงานที่กำลังเร่งปรับปรุงให้กลับมาผ่านเป้าหมาย</p>
          </div>

          <div className="view-toggle" role="group" aria-label="กรองสถานะแผนแก้ไข">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'open', label: 'รอดำเนินการ' },
              { id: 'in_progress', label: 'กำลังเร่งแก้ไข' },
              { id: 'resolved', label: 'แก้ไขแล้ว' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={planFilter === tab.id ? 'active' : ''}
                onClick={() => setPlanFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visiblePlans.length === 0 ? (
          <p className="sub-caption">ยังไม่มีรายการแผนแก้ไขในหมวดหมู่นี้</p>
        ) : (
          <div className="plans-cards-grid">
            {visiblePlans.map((ap) => {
              const chipCls =
                ap.status === 'resolved'
                  ? 'chip-green'
                  : ap.status === 'in_progress'
                    ? 'chip-amber'
                    : 'chip-red';

              return (
                <div key={ap.id} className="plan-card">
                  <div className="plan-card-head">
                    <span className="dept-mini-tag">
                      {ap.kpiName} ({ap.periodKey})
                    </span>
                    <span className={`status-chip ${chipCls}`}>
                      {PLAN_TH[ap.status] || ap.status}
                    </span>
                  </div>
                  <h3>{ap.title}</h3>
                  <p>แนวทางแก้ไข: {ap.actionPlan}</p>
                  <div className="plan-card-foot">
                    <span>ผู้รับผิดชอบ: {ap.ownerName || '-'}</span>
                    {canManagePlans && ap.status !== 'resolved' && (
                      <button
                        type="button"
                        className="p-btn p-btn-outline p-btn-sm"
                        onClick={() => handleResolvePlan(ap.id)}
                      >
                        ทำเครื่องหมายแก้ไขสำเร็จ
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
