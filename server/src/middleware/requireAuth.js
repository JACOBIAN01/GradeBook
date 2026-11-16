import { AUTH_COOKIE } from '../controllers/AuthController.js';
import { HttpError } from '../errors/HttpError.js';

/** Puts the logged-in email on req.user. The email always comes from the token, never the request. */
export const requireAuth = (authService) => (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next(HttpError.unauthorized());
  try {
    req.user = authService.verify(token);
    next();
  } catch (err) {
    next(err);
  }
};
