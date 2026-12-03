export default function DepartmentRankingView({ departments }) {
  const sorted = [...(departments || [])].sort(
    (a, b) => (b.score ?? -1) - (a.score ?? -1)
  );

  return (
    <section className="portal-view active">
      <div className="section-heading">
        <div>
          <h2>เปรียบเทียบความสำเร็จแยกตามฝ่าย</h2>
          <p>จัดอันดับคะแนนเฉลี่ยถ่วงน้ำหนักของแต่ละฝ่ายในรอบเดือนที่เลือก</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="sub-caption">ยังไม่มีข้อมูลคะแนนรายฝ่าย</p>
      ) : (
        <div className="ranking-stack">
          {sorted.map((d, idx) => {
            const score = d.score ?? 0;
            const clamped = Math.min(Math.max(score, 0), 100);
            const barCls =
              score >= 95 ? 'bg-green' : score >= 80 ? 'bg-amber' : 'bg-red';

            return (
              <div key={d.departmentId || d.departmentName} className="rank-card">
                <div className="rank-num">#{idx + 1}</div>
                <div>
                  <strong>{d.departmentName}</strong>
                  <div className="sub-caption" style={{ margin: 0, fontSize: '0.82rem' }}>
                    ตัวชี้วัดทั้งหมด {d.totalKpis} รายการ
                  </div>
                </div>
                <div>
                  <div className="p-bar-track">
                    <div className={`p-bar-fill ${barCls}`} style={{ width: `${clamped}%` }} />
                  </div>
                  <div className="sub-caption" style={{ margin: 0, fontSize: '0.8rem' }}>
                    ผ่านเป้า {d.statusCounts.green} • เฝ้าระวัง {d.statusCounts.amber} •
                    ต่ำกว่าเกณฑ์ {d.statusCounts.red}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: '1.35rem' }}>
                    {d.score !== null ? `${d.score}%` : '-'}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
