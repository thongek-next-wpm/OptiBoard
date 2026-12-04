import { ROLE_TH } from '../utils/formatters.js';
import {
  BrandMark,
  IconClipboard,
  IconDashboard,
  IconLogout,
  IconMoon,
  IconSun,
  IconTrophy,
} from './Icons.jsx';

export default function TopNavbar({
  user,
  activeView,
  onChangeView,
  period,
  onChangePeriod,
  theme,
  onToggleTheme,
  onLogout,
}) {
  const roleLabel = ROLE_TH[user?.role] || user?.role || '';
  const initials = (user?.fullName || user?.username || 'U').trim().slice(0, 2).toUpperCase();

  return (
    <header className="portal-topbar">
      <div className="topbar-inner">
        <div className="portal-logo">
          <span className="portal-logo-mark">
            <BrandMark />
          </span>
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
            <IconDashboard />
            <span>ภาพรวมเป้าหมาย</span>
          </button>
          <button
            type="button"
            className={`p-tab ${activeView === 'departments' ? 'active' : ''}`}
            onClick={() => onChangeView('departments')}
          >
            <IconTrophy />
            <span>เปรียบเทียบรายฝ่าย</span>
          </button>
          <button
            type="button"
            className={`p-tab ${activeView === 'workspace' ? 'active' : ''}`}
            onClick={() => onChangeView('workspace')}
          >
            <IconClipboard />
            <span>ส่งผลงาน / แผนแก้ไข</span>
          </button>
        </nav>

        <div className="topbar-right">
          <label className="period-picker">
            <span>รอบเดือน</span>
            <input
              type="month"
              value={period}
              onChange={(e) => onChangePeriod(e.target.value)}
              aria-label="เลือกรอบเดือน"
            />
          </label>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
            aria-label={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
          >
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>

          <div className="user-chip">
            <span className="user-avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="user-meta">
              <strong>{user?.fullName}</strong>
              <span>{roleLabel}</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="logout-btn"
              title="ออกจากระบบ"
              aria-label="ออกจากระบบ"
            >
              <IconLogout />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
