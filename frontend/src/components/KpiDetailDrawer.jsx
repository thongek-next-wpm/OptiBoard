import { useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import { explainKpiInPlainThai, fmtNumber } from '../utils/formatters.js';

export default function KpiDetailDrawer({ card, onClose }) {
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!card) return;
    let active = true;
    setLoading(true);
    apiRequest(`/api/kpis/${card.id}/history`)
      .then((res) => {
        if (active) setHistoryData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [card]);

  if (!card) return null;

  const explain = explainKpiInPlainThai(card);
  const history = historyData?.history || [];
  const maxVal =
    history.length > 0
      ? Math.max(
          1,
          ...history.flatMap((h) => [Number(h.target) || 0, Number(h.actual) || 0])
        )
      : 1;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="kpi-drawer">
        <div className="drawer-top">
          <div>
            <span className="dept-mini-tag">{card.departmentName || 'ส่วนกลาง'}</span>
            <h2 style={{ marginTop: '6px' }}>
              {card.name} (หน่วย: {card.unit})
            </h2>
          </div>
          <button type="button" className="p-btn p-btn-ghost" onClick={onClose}>
            ปิด ✕
          </button>
        </div>

        <div className="drawer-summary-box">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
            }}
          >
            <div>
              <span className="sub-caption">ผลงานรอบปัจจุบัน</span>
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                {fmtNumber(card.actual)} {card.unit}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="sub-caption">เป้าหมาย</span>
              <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                {fmtNumber(card.target)} {card.unit}
              </div>
            </div>
          </div>
          <div className={`plain-explain ${explain.cls}`} style={{ marginTop: '8px' }}>
            {explain.text}
          </div>
        </div>

        <h3 className="drawer-sec-title">กราฟเปรียบเทียบเป้าหมายกับผลงานจริงย้อนหลัง</h3>
        <div className="chart-legend">
          <span>
            <i className="leg-box leg-target" /> เป้าหมายที่ตั้งไว้
          </span>
          <span>
            <i className="leg-box leg-actual" /> ผลงานที่ทำได้จริง
          </span>
        </div>

        {loading ? (
          <p className="sub-caption">กำลังโหลดข้อมูลย้อนหลัง...</p>
        ) : history.length === 0 ? (
          <p className="sub-caption">ยังไม่มีข้อมูลย้อนหลัง</p>
        ) : (
          <>
            <div className="portal-bar-chart">
              {history.map((h) => {
                const th =
                  h.target !== null
                    ? Math.max(6, Math.round((Number(h.target) / maxVal) * 118))
                    : 4;
                const ah =
                  h.actual !== null
                    ? Math.max(6, Math.round((Number(h.actual) / maxVal) * 118))
                    : 4;
                return (
                  <div key={h.periodKey} className="p-chart-col">
                    <div className="p-chart-bars">
                      <div
                        className="p-bar p-bar-t"
                        style={{ height: `${th}px` }}
                        title={`เป้าหมาย: ${fmtNumber(h.target)}`}
                      />
                      <div
                        className="p-bar p-bar-a"
                        style={{ height: `${ah}px` }}
                        title={`ผลงานจริง: ${fmtNumber(h.actual)}`}
                      />
                    </div>
                    <strong style={{ fontSize: '0.8rem' }}>{h.periodKey}</strong>
                  </div>
                );
              })}
            </div>

            <h3 className="drawer-sec-title">ตารางข้อมูลรายรอบเดือน</h3>
            <div className="drawer-history-list">
              {[...history].reverse().map((h) => (
                <div key={h.periodKey} className="hist-row">
                  <strong>รอบ {h.periodKey}</strong>
                  <span>
                    เป้าหมาย: <strong>{fmtNumber(h.target)}</strong> | ผลงานจริง:{' '}
                    <strong style={{ color: 'var(--p-brand)' }}>
                      {fmtNumber(h.actual)}
                    </strong>{' '}
                    {card.unit}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
