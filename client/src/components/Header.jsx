import { useLocation, useNavigate } from 'react-router-dom';
import { APP_CONFIG } from '../config/app.js';
import { api } from '../api/ApiClient.js';

export default function Header() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const signedIn = pathname !== '/login';

  async function handleLogout() {
    await api.logout().catch(() => {});
    navigate('/login', { replace: true });
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <div className="brand">
          {/* Decorative: the app name is right next to it, so alt is empty. */}
          <img className="brand__icon" src="/apple-touch-icon.png" alt="" width="40" height="40" />
          <div>
            <p className="wordmark">{APP_CONFIG.appName}</p>
            {/* Each part stays on one line; on narrow screens the break happens at the dot. */}
            <p className="site-header__subtitle">
              <span>{APP_CONFIG.batchLabel}</span> · <span>{APP_CONFIG.instituteName}</span>
            </p>
          </div>
        </div>
        {signedIn && (
          <button type="button" className="btn btn--quiet" onClick={handleLogout}>
            Log out
          </button>
        )}
      </div>
    </header>
  );
}
