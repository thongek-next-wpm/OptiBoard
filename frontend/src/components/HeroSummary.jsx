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
    ? 'var(--p-neutral-border)'
    : score >= 95
      ? 'var(--p-green-bright)'
      : score >= 80
        ? 'var(--p-amber-bright)'
        : 'var(--p-red-bright)';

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

  const pctOfTotal = (val) => (total > 0 ? `${Math.round((val / total) * 100)}%` : '0%');

  return (
    <div className="hero-summary-card">
      <div className="donut-box">
        <svg viewBox="0 0 120 120" className="donut-svg" aria-hidden="true">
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
          <strong className="tabular">{hasScore ? `${score}%` : '-'}</strong>
          <span>คะแนนรวม</span>
        </div>
      </div>

      <div className="hero-summary-info">
        <div className="hero-top-meta">
          <div className="live-sync-tag">
            <span className="sync-dot" />
            <span>{lastSyncedText || 'ซิงก์ข้อมูลล่าสุดอัตโนมัติ'}</span>
          </div>
        </div>

        <h1>ภาพรวมเป้าหมายองค์กร รอบเดือน {period}</h1>
        <p className="hero-desc">{plainDesc}</p>

        <div className="status-filter-grid" role="group" aria-label="กรองตามสถานะตัวชี้วัด">
          <button
            type="button"
            className={`stat-filter-card ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('all')}
          >
            <span className="stat-filter-label">
              <i className="stat-dot all" />
              ทั้งหมด
            </span>
            <div className="stat-filter-value">
              <strong className="tabular">{total}</strong>
              <span>รายการ</span>
            </div>
          </button>

          <button
            type="button"
            className={`stat-filter-card tone-green ${statusFilter === 'green' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('green')}
          >
            <span className="stat-filter-label">
              <i className="stat-dot green" />
              ผ่านเป้าหมาย
            </span>
            <div className="stat-filter-value">
              <strong className="tabular">{counts.green}</strong>
              <span className="tabular">({pctOfTotal(counts.green)})</span>
            </div>
          </button>

          <button
            type="button"
            className={`stat-filter-card tone-amber ${statusFilter === 'amber' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('amber')}
          >
            <span className="stat-filter-label">
              <i className="stat-dot amber" />
              ต้องเฝ้าระวัง
            </span>
            <div className="stat-filter-value">
              <strong className="tabular">{counts.amber}</strong>
              <span className="tabular">({pctOfTotal(counts.amber)})</span>
            </div>
          </button>

          <button
            type="button"
            className={`stat-filter-card tone-red ${statusFilter === 'red' ? 'active' : ''}`}
            onClick={() => onChangeStatusFilter('red')}
          >
            <span className="stat-filter-label">
              <i className="stat-dot red" />
              ต่ำกว่าเกณฑ์
            </span>
            <div className="stat-filter-value">
              <strong className="tabular">{counts.red}</strong>
              <span className="tabular">({pctOfTotal(counts.red)})</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
