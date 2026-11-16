import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { api } from '../api/ApiClient.js';

/**
 * Loads the student's dashboard once for all signed-in pages.
 * No session → back to /login. Pages read the data with useOutletContext().
 */
export default function ProtectedRoute() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let active = true;
    api.getMyMarks()
      .then((data) => active && setState({ status: 'ready', data }))
      .catch((error) => active && setState({ status: 'error', error }));
    return () => { active = false; };
  }, []);

  if (state.status === 'loading') return <p className="status">Loading your marks…</p>;
  if (state.status === 'error') {
    if (state.error.isUnauthorized) return <Navigate to="/login" replace />;
    return <p className="status status--error" role="alert">{state.error.message}</p>;
  }
  return <Outlet context={state.data} />;
}
