export default function DepartmentStrip({
  departments,
  selectedDeptId,
  onSelectDept,
  onClearDept,
}) {
  return (
    <section className="section-block">
      <div className="section-heading">
        <div>
          <h2>เลือกดูตามฝ่ายงาน</h2>
          <p>คลิกเลือกการ์ดฝ่ายเพื่อกรองดูเฉพาะตัวชี้วัดของฝ่ายนั้น (คลิกซ้ำเพื่อดูทั้งหมด)</p>
        </div>
        {selectedDeptId && (
          <button type="button" className="p-btn p-btn-outline p-btn-sm" onClick={onClearDept}>
            แสดงทุกฝ่ายทั้งหมด
          </button>
        )}
      </div>

      {!departments || departments.length === 0 ? (
        <p className="sub-caption">ยังไม่มีข้อมูลแยกตามฝ่าย</p>
      ) : (
        <div className="dept-strip">
          {departments.map((d) => {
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
            const isSelected = selectedDeptId === d.departmentId;

            return (
              <button
                key={d.departmentId || d.departmentName}
                type="button"
                className={`dept-tile ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectDept(d.departmentId, d.departmentName)}
                aria-pressed={isSelected}
              >
                <div className="dept-tile-head">
                  <span className="dept-tile-name">{d.departmentName}</span>
                  <span className="dept-tile-score tabular">
                    {d.score !== null && d.score !== undefined ? `${d.score}%` : '-'}
                  </span>
                </div>
                <div className="p-bar-track">
                  <div className={`p-bar-fill ${barCls}`} style={{ width: `${clamped}%` }} />
                </div>
                <div className="dept-tile-meta">
                  <span>
                    ผ่านเป้า <strong className="tabular">{d.statusCounts.green}</strong> /{' '}
                    <span className="tabular">{d.totalKpis}</span> รายการ
                  </span>
                  {d.statusCounts.red > 0 && (
                    <span className="color-red tabular" style={{ fontWeight: 700 }}>
                      ต่ำกว่าเกณฑ์ {d.statusCounts.red}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
