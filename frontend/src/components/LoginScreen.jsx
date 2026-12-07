import { useState } from 'react';
import { apiRequest, setStoredToken } from '../api.js';
import { isDemoMode } from '../demoApi.js';
import { BrandMark, IconEye } from './Icons.jsx';

export default function LoginScreen({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setStoredToken(res.token);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="portal-auth-screen">
      <div className="portal-auth-split">
        <div className="portal-auth-hero">
          <div className="portal-auth-hero-content">
            <div className="portal-pill-tag">
              <span className="sync-dot" />
              <span>ระบบติดตามเป้าหมายองค์กร</span>
            </div>
            <h1>เห็นภาพรวมเป้าหมายชัดเจน เข้าใจง่ายในหน้าเดียว</h1>
            <p>
              ติดตามความก้าวหน้าตัวชี้วัดของบริษัทและแต่ละแผนก เปรียบเทียบผลงานจริงกับเป้าหมาย
              พร้อมดูแนวโน้มและแผนการดำเนินงานแบบเรียลไทม์
            </p>
            <div className="hero-highlights">
              <div className="highlight-item">
                <span className="hi-icon hi-green">✓</span>
                <div>
                  <strong>สรุปผลแบบเข้าใจทันที</strong>
                  <span>บอกชัดเจนว่าเกินเป้าหรือขาดอีกเท่าไหร่โดยไม่ต้องคำนวณเอง</span>
                </div>
              </div>
              <div className="highlight-item">
                <span className="hi-icon hi-blue">◎</span>
                <div>
                  <strong>เจาะลึกรายแผนกและแนวโน้ม</strong>
                  <span>คลิกเลือกแผนกหรือดูกราฟเปรียบเทียบย้อนหลังรายเดือนได้ทันที</span>
                </div>
              </div>
            </div>
          </div>

          <div className="auth-preview-strip" aria-hidden="true">
            <div className="auth-mini-stat">
              <span>ความแม่นยำข้อมูล</span>
              <strong className="tabular">Real-time</strong>
            </div>
            <div className="auth-mini-stat">
              <span>มุมมองวิเคราะห์</span>
              <strong className="tabular">รายฝ่าย</strong>
            </div>
            <div className="auth-mini-stat">
              <span>ติดตามผล</span>
              <strong className="tabular">รายเดือน</strong>
            </div>
          </div>
        </div>

        <div className="portal-auth-box">
          <div className="portal-logo">
            <span className="portal-logo-mark">
              <BrandMark />
            </span>
            <div>
              <strong>OptiBoard</strong>
              <span>กระดานเป้าหมายและผลงานองค์กร</span>
            </div>
          </div>

          <h2>เข้าสู่ระบบสำหรับบุคลากร</h2>
          <p className="sub-caption">กรอกรหัสพนักงานหรือชื่อผู้ใช้ที่ได้รับจากบริษัท</p>

          <form onSubmit={handleSubmit} className="form-stack">
            <label className="field-label">
              รหัสพนักงาน / ชื่อผู้ใช้
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="เช่น EMP001 หรือรหัสพนักงานของคุณ"
                autoComplete="username"
                required
              />
            </label>

            <label className="field-label">
              รหัสผ่าน
              <div className="input-with-action">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                >
                  <IconEye open={showPassword} />
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="p-btn p-btn-primary p-btn-block"
              disabled={submitting}
            >
              {submitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าใช้งานกระดานเป้าหมาย'}
            </button>

            {isDemoMode() && (
              <button
                type="button"
                className="p-btn p-btn-block"
                style={{
                  background: '#f1f5f9',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.88rem',
                }}
                onClick={() => {
                  setUsername('EMP001');
                  setPassword('Password123!');
                }}
              >
                กรอกบัญชี Demo อัตโนมัติ (EMP001 / Password123!)
              </button>
            )}

            {error && (
              <div className="err-banner" role="alert">
                <span>!</span>
                <span>{error}</span>
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
