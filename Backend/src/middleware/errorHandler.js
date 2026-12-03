import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'ข้อมูลที่กรอกไม่ถูกต้อง',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (err && typeof err === 'object' && 'code' in err) {
    if (err.code === '23505' || (err.code === 'ERR_SQLITE_ERROR' && String(err.message).includes('UNIQUE'))) {
      res.status(409).json({ error: 'ข้อมูลรหัสหรือชื่อนี้มีอยู่ในระบบแล้ว', detail: err.detail || err.message });
      return;
    }
    if (err.code === '23503' || (err.code === 'ERR_SQLITE_ERROR' && String(err.message).includes('FOREIGN KEY'))) {
      res.status(400).json({ error: 'ไม่พบข้อมูลอ้างอิงที่ระบุ', detail: err.detail || err.message });
      return;
    }
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในระบบเซิร์ฟเวอร์' });
}
