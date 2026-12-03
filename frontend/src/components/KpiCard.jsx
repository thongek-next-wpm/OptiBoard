import { STATUS_TH, explainKpiInPlainThai, fmtNumber } from '../utils/formatters.js';

export default function KpiCard({ card, onOpenDrawer }) {
  const explain = explainKpiInPlainThai(card);
  const pct =
    card.achievementPct !== null ? Math.min(Math.max(card.achievementPct, 0), 100) : 0;
  const barCls =
    card.status === 'green'
      ? 'bg-green'
      : card.status === 'amber'
        ? 'bg-amber'
        : 'bg-red';
  const statusText = STATUS_TH[card.status] || card.status;

  return (
    <article className={`kpi-card status-${card.status}`}>
      <div>
        <div className="kpi-card-top">
          <span className="dept-mini-tag">{card.departmentName || 'ส่วนกลาง'}</span>
          <span className={`status-chip chip-${card.status}`}>{statusText}</span>
        </div>
        <h3 className="kpi-title">{card.name}</h3>
      </div>

      <div className="kpi-numbers-box">
        <div>
          <div className="sub-caption" style={{ margin: 0, fontSize: '0.76rem' }}>
            ผลงานที่ทำได้จริง
          </div>
          <span className="actual-big">{fmtNumber(card.actual)}</span>{' '}
          <span className="actual-unit">{card.actual !== null ? card.unit : ''}</span>
        </div>
        <div className="target-side">
          เป้าหมายที่ตั้งไว้
          <strong>
            {fmtNumber(card.target)} {card.target !== null ? card.unit : ''}
          </strong>
        </div>
      </div>

      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.82rem',
            marginBottom: '5px',
          }}
        >
          <span className={`plain-explain ${explain.cls}`}>{explain.text}</span>
          <strong>{card.achievementPct !== null ? `${card.achievementPct}%` : '-'}</strong>
        </div>
        <div className="p-bar-track" style={{ margin: 0 }}>
          <div className={`p-bar-fill ${barCls}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {card.latestNote && (
        <div className="kpi-note-line">หมายเหตุล่าสุด: {card.latestNote}</div>
      )}

      <div className="kpi-card-footer">
        <span className="sub-caption" style={{ margin: 0, fontSize: '0.78rem' }}>
          {card.openActionPlans > 0
            ? `มีแผนกำลังแก้ไข ${card.openActionPlans} รายการ`
            : `รหัส: ${card.code}`}
        </span>
        <button
          type="button"
          className="p-btn p-btn-outline"
          onClick={() => onOpenDrawer(card)}
        >
          ดูแนวโน้มย้อนหลัง →
        </button>
      </div>
    </article>
  );
}
