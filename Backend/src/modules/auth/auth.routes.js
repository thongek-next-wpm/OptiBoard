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
      throw new AppError(401, 'Invalid username or password');
    }

    const isMatch = await bcrypt.compare(body.password, user.password_hash);
    if (!isMatch) {
      throw new AppError(401, 'Invalid username or password');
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
