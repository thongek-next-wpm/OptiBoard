import { ROLE_TH } from '../utils/formatters.js';

export default function TopNavbar({
  user,
  activeView,
  onChangeView,
  period,
  onChangePeriod,
  onLogout,
}) {
  const roleLabel = ROLE_TH[user?.role] || user?.role || '';
  const canAccessAdmin = user && ['admin', 'executive'].includes(user.role);

  return (
    <header className="portal-topbar">
      <div className="topbar-inner">
        <div className="portal-logo">
          <span className="portal-logo-mark">O</span>
          <div>
            <strong>OptiBoard</strong>
            <span>ระบบติดตามเป้าหมายองค์กร</span>
          </div>
        </div>

        <nav className="portal-tabs" aria-label="เมนูหลัก">
          <button
            type="button"
            className={`p-tab ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={() => onChangeView('dashboard')}
          >
            ภาพรวมเป้าหมาย
          </button>
          <button
            type="button"
            className={`p-tab ${activeView === 'departments' ? 'active' : ''}`}
            onClick={() => onChangeView('departments')}
          >
            เปรียบเทียบรายฝ่าย
          </button>
          <button
            type="button"
            className={`p-tab ${activeView === 'workspace' ? 'active' : ''}`}
            onClick={() => onChangeView('workspace')}
          >
            ส่งผลงาน / แผนแก้ไข
          </button>
        </nav>

        <div className="topbar-right">
          <div className="period-picker">
            <span>รอบเดือน</span>
            <input
              type="month"
              value={period}
              onChange={(e) => onChangePeriod(e.target.value)}
            />
          </div>

          {canAccessAdmin && (
            <a href="/admin/" className="p-btn p-btn-outline">
              จัดการหลังบ้าน
            </a>
          )}

          <div className="user-chip">
            <span>
              {user?.fullName} ({roleLabel})
            </span>
            <button type="button" onClick={onLogout} className="logout-link">
              ออก
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
