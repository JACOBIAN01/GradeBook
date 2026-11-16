import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { HttpError } from '../errors/HttpError.js';

export const normalizeEmail = (email) => String(email ?? '').trim().toLowerCase();

export class AuthService {
  constructor({ userRepository, jwtSecret, tokenTtl = '2h' }) {
    this.userRepository = userRepository;
    this.jwtSecret = jwtSecret;
    this.tokenTtl = tokenTtl;
  }

  async login(rawEmail, rawPassword) {
    const email = normalizeEmail(rawEmail);
    const password = String(rawPassword ?? '').trim();
    if (!email || !password) throw HttpError.badRequest('Enter your email and password.');

    const user = await this.userRepository.findByEmail(email);
    // Same message for unknown email and wrong password, so emails can't be probed.
    if (!user || !AuthService.safeEqual(user.password, password)) {
      throw HttpError.unauthorized('Email or password is incorrect.');
    }
    return jwt.sign({ sub: email }, this.jwtSecret, { expiresIn: this.tokenTtl });
  }

  verify(token) {
    try {
      const payload = jwt.verify(token, this.jwtSecret);
      return { email: payload.sub };
    } catch {
      throw HttpError.unauthorized();
    }
  }

  /** Constant-time string compare (passwords are compared as strings). */
  static safeEqual(a, b) {
    const ha = crypto.createHash('sha256').update(String(a)).digest();
    const hb = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(ha, hb);
  }
}
