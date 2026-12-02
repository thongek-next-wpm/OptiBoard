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
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (err && typeof err === 'object' && 'code' in err) {
    if (err.code === '23505' || (err.code === 'ERR_SQLITE_ERROR' && String(err.message).includes('UNIQUE'))) {
      res.status(409).json({ error: 'Resource already exists', detail: err.detail || err.message });
      return;
    }
    if (err.code === '23503' || (err.code === 'ERR_SQLITE_ERROR' && String(err.message).includes('FOREIGN KEY'))) {
      res.status(400).json({ error: 'Referenced resource not found', detail: err.detail || err.message });
      return;
    }
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
}
