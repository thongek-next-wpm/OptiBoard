export default function HeroSummary({
  period,
  summary,
  statusFilter,
  onChangeStatusFilter,
  lastSyncedText,
}) {
  const circumference = 314.16;
  const score = summary?.overallScore;
  const hasScore = score !== null && score !== undefined;
  const clamped = hasScore ? Math.min(Math.max(score, 0), 100) : 0;
  const dashOffset = hasScore
    ? circumference - (clamped / 100) * circumference
    : circumference;
  const strokeColor = !hasScore
    ? '#cbd5e1'
    : score >= 95
      ? 'var(--p-green)'
      : score >= 80
        ? 'var(--p-amber)'
        : 'var(--p-red)';

  const counts = summary?.statusCounts || { green: 0, amber: 0, red: 0, no_data: 0 };
  const total = summary?.totalKpis ?? 0;

  let plainDesc = 'กำลังคำนวณสรุปผลตัวชี้วัดขององค์กร...';
  if (summary) {
    if (total === 0) {
      plainDesc = 'ยังไม่มีตัวชี้วัดที่เปิดใช้งานในรอบเวลานี้';
    } else if (counts.red > 0) {
      plainDesc = `ผ่านเป้าหมายแล้ว ${counts.green} รายการ • เฝ้าระวัง ${counts.amber} รายการ • มี ${counts.red} รายการต่ำกว่าเกณฑ์ที่ต้องเร่งแก้ไข`;
    } else if (counts.amber > 0) {
      plainDesc = `ภาพรวมอยู่ในเกณฑ์ดี! ผ่านเป้าหมายแล้ว ${counts.green} จาก ${total} รายการ และมี ${counts.amber} รายการที่ควรติดตามใกล้ชิด`;
    } else {
      plainDesc = 'ยอดเยี่ยม! ตัวชี้วัดที่มีข้อมูลทั้งหมดผ่านเป้าหมายครบถ้วน';
    }
  }

  return (
    <div className="hero-summary-card">
      <div className="donut-box">
        <svg viewBox="0 0 120 120" className="donut-svg">
          <circle cx="60" cy="60" r="50" className="donut-bg" />
          <circle
            cx="60"
            cy="60"
            r="50"
            className="donut-ring"
            style={{
              strokeDashoffset: dashOffset,
              stroke: strokeColor,
            }}
          />
        </svg>
        <div className="donut-center">
          <strong>{hasScore ? `${score}%` : '-'}</strong>
          <span>คะแนนรวม</span>
        </div>
      </div>

      <div className="hero-summary-info">
        <div className="live-sync-tag">
          <span className="sync-dot" />
          <span>{lastSyncedText || 'ซิงก์ข้อมูลล่าสุดอัตโนมัติ'}</span>
        </div>
        <h1>ภาพรวมเป้าหมายองค์กร รอบเดือน {period}</h1>
        <p className="hero-desc">{plainDesc}</p>

        <div className="status-pills">
          <button
            type="button"
            className={`s-pill ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('all')}
          >
            ทั้งหมด <strong>{total}</strong>
          </button>
          <button
            type="button"
            className={`s-pill s-pill-green ${statusFilter === 'green' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('green')}
          >
            ผ่านเป้าหมาย <strong>{counts.green}</strong>
          </button>
          <button
            type="button"
            className={`s-pill s-pill-amber ${statusFilter === 'amber' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('amber')}
          >
            ต้องเฝ้าระวัง <strong>{counts.amber}</strong>
          </button>
          <button
            type="button"
            className={`s-pill s-pill-red ${statusFilter === 'red' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('red')}
          >
            ต่ำกว่าเกณฑ์ <strong>{counts.red}</strong>
          </button>
        </div>
      </div>
    </div>
  );
}
