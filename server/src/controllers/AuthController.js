export const AUTH_COOKIE = 'gb_token';
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export class AuthController {
  constructor({ authService, isProduction }) {
    this.authService = authService;
    this.cookieOptions = {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: '/',
    };
  }

  login = async (req, res) => {
    const token = await this.authService.login(req.body?.email, req.body?.password);
    res.cookie(AUTH_COOKIE, token, { ...this.cookieOptions, maxAge: TWO_HOURS_MS });
    res.json({ ok: true });
  };

  logout = (req, res) => {
    res.clearCookie(AUTH_COOKIE, this.cookieOptions);
    res.json({ ok: true });
  };
}
