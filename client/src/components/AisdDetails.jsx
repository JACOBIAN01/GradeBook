import { useEffect, useState } from 'react';
import { api } from '../api/ApiClient.js';
import ComponentSection from './ComponentSection.jsx';

const count = (list, status) => list.filter((e) => e.status === status).length;

function submissionSummary(list, noun) {
  if (list.length === 0) return '';
  const done = list.length - count(list, 'not_submitted');
  const delayed = count(list, 'delayed');
  return `${done} of ${list.length} ${noun} submitted${delayed ? ` · ${delayed} delayed` : ''}`;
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
