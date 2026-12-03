import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { env } from '../../config/env.js';
import { authenticate } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const authRouter = Router();

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

const heartbeatSchema = z.object({
  timezone: z.string().max(80).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  accuracyMeters: z.number().nonnegative().nullable().optional(),
  locationNote: z.string().max(200).nullable().optional(),
});

function parseDeviceInfo(uaString = '') {
  const ua = String(uaString);
  let os = 'ไม่ทราบระบบปฏิบัติการ';
  if (ua.includes('Windows NT 10.0')) os = 'Windows 10/11';
  else if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  let browser = 'เว็บเบราว์เซอร์';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  else if (ua.includes('node')) browser = 'Node.js Client';

  return `${os} • ${browser}`;
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || req.ip || '127.0.0.1';
  if (raw === '::1' || raw === '::ffff:127.0.0.1') return '127.0.0.1 (เครื่องเดียวกัน)';
  return raw.replace(/^::ffff:/, '');
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      departmentId: user.department_id,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const result = await query(
      `SELECT id, username, password_hash, full_name, role, department_id, is_active
       FROM users
       WHERE LOWER(username) = LOWER($1)`,
      [body.username]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      throw new AppError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }

    const isMatch = await bcrypt.compare(body.password, user.password_hash);
    if (!isMatch) {
      throw new AppError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role,
        departmentId: user.department_id,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT id, username, full_name, role, department_id
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    const user = result.rows[0];
    if (!user) {
      throw new AppError(404, 'User not found');
    }
    res.json({
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
      departmentId: user.department_id,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const body = changePasswordSchema.parse(req.body);
    const result = await query('SELECT id, password_hash FROM users WHERE id = $1', [req.user.id]);
    const user = result.rows[0];
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const isMatch = await bcrypt.compare(body.currentPassword, user.password_hash);
    if (!isMatch) {
      throw new AppError(400, 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
    }

    const newHash = await bcrypt.hash(body.newPassword, 10);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      req.user.id,
    ]);

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload)
       VALUES ($1, 'USER_CHANGE_PASSWORD', 'user', $2, '{}')`,
      [req.user.id, req.user.id]
    );

    res.json({ message: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/heartbeat', authenticate, async (req, res, next) => {
  try {
    const body = heartbeatSchema.parse(req.body || {});
    const ipAddress = getClientIp(req);
    const deviceInfo = parseDeviceInfo(req.headers['user-agent']);

    await query(
      `INSERT INTO device_sessions (
         user_id, ip_address, device_info, timezone,
         latitude, longitude, accuracy_meters, location_note, last_seen_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       ON CONFLICT (user_id, device_info)
       DO UPDATE SET
         ip_address = EXCLUDED.ip_address,
         timezone = COALESCE(EXCLUDED.timezone, device_sessions.timezone),
         latitude = COALESCE(EXCLUDED.latitude, device_sessions.latitude),
         longitude = COALESCE(EXCLUDED.longitude, device_sessions.longitude),
         accuracy_meters = COALESCE(EXCLUDED.accuracy_meters, device_sessions.accuracy_meters),
         location_note = COALESCE(EXCLUDED.location_note, device_sessions.location_note),
         last_seen_at = NOW()`,
      [
        req.user.id,
        ipAddress,
        deviceInfo,
        body.timezone ?? null,
        body.latitude ?? null,
        body.longitude ?? null,
        body.accuracyMeters ?? null,
        body.locationNote ?? null,
      ]
    );

    res.json({
      ok: true,
      ipAddress,
      deviceInfo,
    });
  } catch (err) {
    next(err);
  }
});
