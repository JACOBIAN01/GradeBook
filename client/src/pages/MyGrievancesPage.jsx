import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/ApiClient.js';
import GrievanceItem from '../components/GrievanceItem.jsx';

export default function MyGrievancesPage() {
  const [state, setState] = useState({ status: 'loading', grievances: [] });
  const [saving, setSaving] = useState({});   // id -> true while saving
  const [errors, setErrors] = useState({});   // id -> message

  useEffect(() => {
    let active = true;
    api.getMyGrievances()
      .then(({ grievances }) => active && setState({ status: 'ready', grievances }))
      .catch((error) => active && setState({ status: 'error', error, grievances: [] }));
    return () => { active = false; };
  }, []);

  const setStatusLocally = (id, status) => setState((s) => ({
    ...s, grievances: s.grievances.map((g) => (g.id === id ? { ...g, status } : g)),
  }));

  async function handleStatusChange(id, status) {
    const previous = state.grievances.find((g) => g.id === id)?.status;
    setStatusLocally(id, status);
    setSaving((s) => ({ ...s, [id]: true }));
    setErrors((e) => ({ ...e, [id]: '' }));
    try {
      await api.setGrievanceStatus(id, status);
    } catch (err) {
      setStatusLocally(id, previous);
      setErrors((e) => ({ ...e, [id]: `Status not saved. ${err.message}` }));
    } finally {
      setSaving((s) => ({ ...s, [id]: false }));
    }
  }

  return (
    <section className="my-grievances">
      <Link className="back-link" to="/">Back to marks</Link>
      <div className="student">
        <div>
          <h1 className="page-title">My grievances</h1>
          <p className="lede">Mark a grievance Resolved once it’s sorted, or set it back to Pending if it isn’t.</p>
        </div>
        <Link className="btn btn--outline" to="/grievance">Raise a grievance</Link>
      </div>

      {state.status === 'loading' && <p className="status">Loading your grievances…</p>}
      {state.status === 'error' && <p className="status status--error" role="alert">{state.error.message}</p>}
      {state.status === 'ready' && state.grievances.length === 0 && (
        <p className="status">You haven’t raised any grievances.</p>
      )}

      <div className="sheets">
        {state.grievances.map((g) => (
          <GrievanceItem
            key={g.id}
            grievance={g}
            saving={Boolean(saving[g.id])}
            error={errors[g.id]}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>
    </section>
  );
}
