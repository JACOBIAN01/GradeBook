import express from 'express';
import cookieParser from 'cookie-parser';
import { requireAuth } from './middleware/requireAuth.js';
import { loginRateLimit } from './middleware/loginRateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';

/** Express 4 doesn't forward rejected promises to the error handler; this does. */
const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

export function createApp({ authService, authController, marksController, grievanceController }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  const auth = requireAuth(authService);

  app.post('/api/login', loginRateLimit, wrap(authController.login));
  app.post('/api/logout', authController.logout);
  app.get('/api/me/marks', auth, wrap(marksController.getMine));
  app.post('/api/grievances', auth, wrap(grievanceController.create));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use(errorHandler);
  return app;
}
