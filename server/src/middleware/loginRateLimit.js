import rateLimit from 'express-rate-limit';
import { normalizeEmail } from '../services/AuthService.js';

/** 5 login attempts per 15 minutes, counted per (normalized) email. */
export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `login:${normalizeEmail(req.body?.email) || req.ip}`,
  validate: { keyGeneratorIpFallback: false },
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});
