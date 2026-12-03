import { useCallback, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from './api.js';
import LoginScreen from './components/LoginScreen.jsx';
import TopNavbar from './components/TopNavbar.jsx';
import HeroSummary from './components/HeroSummary.jsx';
import DepartmentStrip from './components/DepartmentStrip.jsx';
import KpiCard from './components/KpiCard.jsx';
import DepartmentRankingView from './components/DepartmentRankingView.jsx';
import WorkspaceView from './components/WorkspaceView.jsx';
import KpiDetailDrawer from './components/KpiDetailDrawer.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getStoredToken()));
  const [activeView, setActiveView] = useState('dashboard');
  const [period, setPeriod] = useState('2026-12');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDeptId, setSelectedDeptId] = useState(null);
  const [selectedDeptName, setSelectedDeptName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [summary, setSummary] = useState(null);
  const [departmentSummary, setDepartmentSummary] = useState([]);
  const [scorecards, setScorecards] = useState([]);
  const [kpis, setKpis] = useState([]);
  const [actionPlans, setActionPlans] = useState([]);
  const [lastSyncedText, setLastSyncedText] = useState('');
  const [drawerCard, setDrawerCard] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const handleLogout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  const fetchPortalData = useCallback(
    async (targetPeriod = period) => {
      const [dashRes, kpisRes, plansRes] = await Promise.all([
        apiRequest(
          `/api/dashboard/executive?period=${encodeURIComponent(targetPeriod)}`,
          {},
          handleLogout
        ),
        apiRequest('/api/kpis', {}, handleLogout),
        apiRequest('/api/kpis/action-plans', {}, handleLogout),
      ]);

      setSummary(dashRes.summary);
      setDepartmentSummary(dashRes.departmentSummary || []);
      setScorecards(dashRes.scorecards || []);
      setKpis(kpisRes.kpis || []);
      setActionPlans(plansRes.actionPlans || []);
      setLastSyncedText(
        `ซิงก์ข้อมูลอัตโนมัติ • ล่าสุด ${new Date().toLocaleTimeString('th-TH')}`
      );
    },
    [period, handleLogout]
  );

  // ตรวจสอบเซสชันเดิมเมื่อเปิดหน้าเว็บ
  useEffect(() => {
    if (!getStoredToken()) {
      setCheckingSession(false);
      return;
    }
    apiRequest('/api/auth/me', {}, handleLogout)
      .then((me) => setUser(me))
      .catch(() => handleLogout())
      .finally(() => setCheckingSession(false));
  }, [handleLogout]);

  // โหลดข้อมูลครั้งแรกและตั้งเวลา Auto-Refresh + Heartbeat ทุก 8 วินาที
  useEffect(() => {
    if (!user) return undefined;

    const sendHeartbeat = () =>
      apiRequest('/api/auth/heartbeat', {
        method: 'POST',
        body: JSON.stringify({
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Bangkok',
        }),
      }).catch(() => {});

    sendHeartbeat();
    fetchPortalData(period).catch((err) => showToast(err.message));

    const timer = setInterval(() => {
      if (document.hidden) return;
      sendHeartbeat();
      fetchPortalData(period).catch(() => {});
    }, 8000);

    return () => clearInterval(timer);
  }, [user, period, fetchPortalData, showToast]);

  function handleSelectDept(deptId, deptName) {
    if (selectedDeptId === deptId) {
      setSelectedDeptId(null);
      setSelectedDeptName('');
    } else {
      setSelectedDeptId(deptId);
      setSelectedDeptName(deptName);
    }
  }

  if (checkingSession) {
    return null;
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  const trimmedSearch = searchQuery.trim().toLowerCase();
  const visibleScorecards = scorecards.filter((c) => {
    if (selectedDeptId && c.departmentId !== selectedDeptId) return false;
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    if (trimmedSearch) {
      return (
        c.name.toLowerCase().includes(trimmedSearch) ||
        c.code.toLowerCase().includes(trimmedSearch) ||
        (c.departmentName || '').toLowerCase().includes(trimmedSearch)
      );
    }
    return true;
  });

  return (
    <div className="portal-layout">
      <TopNavbar
        user={user}
        activeView={activeView}
        onChangeView={setActiveView}
        period={period}
        onChangePeriod={setPeriod}
        onLogout={handleLogout}
      />

      {toastMsg && <div className="portal-toast">{toastMsg}</div>}

      <main className="portal-container">
        {activeView === 'dashboard' && (
          <section className="portal-view active">
            <HeroSummary
              period={period}
              summary={summary}
              statusFilter={statusFilter}
              onChangeStatusFilter={setStatusFilter}
              lastSyncedText={lastSyncedText}
            />

            <DepartmentStrip
              departments={departmentSummary}
              selectedDeptId={selectedDeptId}
              onSelectDept={handleSelectDept}
              onClearDept={() => {
                setSelectedDeptId(null);
                setSelectedDeptName('');
              }}
            />

            <div className="section-heading">
              <div>
                <h2>
                  {selectedDeptId
                    ? `ตัวชี้วัดของ: ${selectedDeptName}`
                    : 'ตัวชี้วัดทั้งหมดของบริษัท'}
                </h2>
                <p>แสดงค่าผลงานจริงเทียบเป้าหมาย พร้อมสรุปส่วนต่างแบบเข้าใจง่าย</p>
              </div>
              <div className="toolbar-inline">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อตัวชี้วัด..."
                  className="search-box"
                />
              </div>
            </div>

            {visibleScorecards.length === 0 ? (
              <div className="white-panel" style={{ textAlign: 'center' }}>
                <h3>ไม่พบตัวชี้วัดตามเงื่อนไขที่เลือก</h3>
                <p className="panel-sub" style={{ marginBottom: 0 }}>
                  ลองเปลี่ยนตัวกรองสถานะ หรือเลือกดูทุกฝ่ายทั้งหมด
                </p>
              </div>
            ) : (
              <div className="kpi-bento-grid">
                {visibleScorecards.map((card) => (
                  <KpiCard
                    key={card.id}
                    card={card}
                    onOpenDrawer={(selected) => setDrawerCard(selected)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeView === 'departments' && (
          <DepartmentRankingView departments={departmentSummary} />
        )}

        {activeView === 'workspace' && (
          <WorkspaceView
            user={user}
            defaultPeriod={period}
            kpis={kpis}
            actionPlans={actionPlans}
            onDataMutated={() => fetchPortalData(period)}
            onNotify={showToast}
          />
        )}
      </main>

      <KpiDetailDrawer card={drawerCard} onClose={() => setDrawerCard(null)} />
    </div>
  );
}
