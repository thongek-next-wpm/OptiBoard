export default function DepartmentRankingView({ departments }) {
  const sorted = [...(departments || [])].sort(
    (a, b) => (b.score ?? -1) - (a.score ?? -1)
  );

  return (
    <section className="portal-view">
      <div className="section-heading">
        <div>
          <h2>เปรียบเทียบความสำเร็จแยกตามฝ่าย</h2>
          <p>จัดอันดับคะแนนเฉลี่ยถ่วงน้ำหนักของแต่ละฝ่ายในรอบเดือนที่เลือก</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="white-panel empty-state">
          <h3>ยังไม่มีข้อมูลคะแนนรายฝ่าย</h3>
          <p className="sub-caption">เมื่อมีการบันทึกตัวชี้วัด ระบบจะจัดอันดับให้อัตโนมัติ</p>
        </div>
      ) : (
        <div className="ranking-stack">
          {sorted.map((d, idx) => {
            const score = d.score ?? 0;
            const clamped = Math.min(Math.max(score, 0), 100);
            const barCls =
              d.score === null || d.score === undefined
                ? 'bg-neutral'
                : score >= 95
                  ? 'bg-green'
                  : score >= 80
                    ? 'bg-amber'
                    : 'bg-red';
            const rankClass =
              idx === 0 ? 'top-1' : idx === 1 ? 'top-2' : idx === 2 ? 'top-3' : '';

            return (
              <div key={d.departmentId || d.departmentName} className="rank-card">
                <div className={`rank-badge tabular ${rankClass}`}>#{idx + 1}</div>
                <div>
                  <strong style={{ fontSize: '1rem' }}>{d.departmentName}</strong>
                  <div className="sub-caption tabular" style={{ fontSize: '0.82rem' }}>
                    ตัวชี้วัดทั้งหมด {d.totalKpis} รายการ
                  </div>
                </div>
                <div>
                  <div className="p-bar-track" style={{ marginBottom: '7px' }}>
                    <div className={`p-bar-fill ${barCls}`} style={{ width: `${clamped}%` }} />
                  </div>
                  <div className="sub-caption tabular" style={{ fontSize: '0.8rem' }}>
                    ผ่านเป้า <strong className="color-green">{d.statusCounts.green}</strong> •
                    เฝ้าระวัง <strong className="color-amber">{d.statusCounts.amber}</strong> •
                    ต่ำกว่าเกณฑ์ <strong className="color-red">{d.statusCounts.red}</strong>
                  </div>
                </div>
                <div className="rank-score tabular">
                  {d.score !== null && d.score !== undefined ? `${d.score}%` : '-'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
