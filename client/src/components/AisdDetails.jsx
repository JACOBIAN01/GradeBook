import { useEffect, useState } from 'react';
import { api } from '../api/ApiClient.js';
import ComponentSection from './ComponentSection.jsx';

// An entry can stand for several forms (e.g. "Logs 1–2 (Google Form)" has count 2).
const size = (e) => e.count ?? 1;
const total = (list, status) => list.filter((e) => !status || e.status === status).reduce((n, e) => n + size(e), 0);

function submissionSummary(list, noun) {
  const all = total(list);
  if (all === 0) return '';
  const done = all - total(list, 'not_submitted');
  const delayed = total(list, 'delayed');
  return `${done} of ${all} ${noun} submitted${delayed ? ` · ${delayed} delayed` : ''}`;
}

/** Loads and shows every AISD form: bi-weekly logs, monthly reports, manager feedback. */
export default function AisdDetails() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let active = true;
    api.getAisdComponents()
      .then((data) => active && setState({ status: 'ready', data }))
      .catch((error) => active && setState({ status: 'error', error }));
    return () => { active = false; };
  }, []);

  if (state.status === 'loading') return <p className="components__status">Loading form details…</p>;
  if (state.status === 'error') return <p className="components__status">Form details are unavailable right now.</p>;

  const { biWeeklyLogs, monthlyReports, managerFeedback, settings } = state.data;

  return (
    <div className="components">
      <ComponentSection
        title="Bi-weekly logs"
        summary={submissionSummary(biWeeklyLogs, 'logs')}
        entries={biWeeklyLogs}
        footnote={`Delayed means filled more than ${settings.biWeeklyCutoffDays} days after release.`}
      />
      <ComponentSection
        title="Monthly reports"
        summary={submissionSummary(monthlyReports, 'reports')}
        entries={monthlyReports}
        filledLabel="Submitted"
        footnote={`Delayed means submitted more than ${settings.monthlyReportCutoffDays} days after release.`}
        renderExtra={(r) => (r.managerReviewed ? <span>Manager reviewed: {r.managerReviewed}</span> : null)}
      />
      <ComponentSection
        title="Manager feedback"
        summary={managerFeedback.length ? `${managerFeedback.length} received` : ''}
        entries={managerFeedback}
        filledLabel="Filled by manager"
        renderExtra={(f) => (
          <>
            <ul className="ratings" aria-label="Ratings">
              {f.ratings.map((r) => (
                <li key={r.label}><span>{r.label}</span> <strong>{r.score}/{r.outOf}</strong></li>
              ))}
            </ul>
            {f.accuracy && <span>Report accuracy: {f.accuracy}</span>}
          </>
        )}
      />
    </div>
  );
}
