import { formatDay } from '../lib/dateFormat.js';

const STATUSES = ['Pending', 'Resolved'];

/** One grievance with its status dropdown and the instructor's reply. Presentational. */
export default function GrievanceItem({ grievance, saving, error, onStatusChange }) {
  const { id, category, text, status, comment, submittedAt } = grievance;
  const options = STATUSES.includes(status) ? STATUSES : [status, ...STATUSES];
  const selectId = `status-${id}`;

  return (
    <article className={`paper grievance-item grievance-item--${status.toLowerCase()}`}>
      <header className="grievance-item__head">
        <div>
          <h2 className="grievance-item__subject">{category}</h2>
          <p className="grievance-item__meta">
            {formatDay(submittedAt)}{submittedAt ? ' · ' : ''}<span className="grievance-item__id">{id}</span>
          </p>
        </div>
        <div className="grievance-item__status">
          <label htmlFor={selectId} className="field__label">Status</label>
          <select
            id={selectId}
            value={status}
            disabled={saving}
            onChange={(e) => onStatusChange(id, e.target.value)}
          >
            {options.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {saving && <span className="grievance-item__saving" role="status">Saving…</span>}
        </div>
      </header>

      <details className="grievance-item__text">
        <summary>Your grievance</summary>
        <p>{text}</p>
      </details>

      <div className={comment ? 'reply' : 'reply reply--empty'}>
        <p className="reply__label">Instructor comment</p>
        <p className="reply__text">{comment || 'No reply yet.'}</p>
      </div>

      {error && <p className="form__error" role="alert">{error}</p>}
    </article>
  );
}
