import { formatSheetDate } from '../lib/dateFormat.js';
import StatusChip from './StatusChip.jsx';

/** One collapsible component (e.g. bi-weekly logs) listing every form. Presentational. */
export default function ComponentSection({ title, summary, footnote, entries, filledLabel = 'Filled', renderExtra }) {
  return (
    <details className="component">
      <summary className="component__summary">
        <span className="component__title">{title}</span>
        <span className="component__count">{summary}</span>
      </summary>

      {entries.length === 0 ? (
        <p className="component__empty">Nothing recorded yet.</p>
      ) : (
        <ol className="component__list">
          {entries.map((e) => {
            const extra = renderExtra?.(e);
            const datesKnown = e.releasedOn || e.submittedOn;
            return (
              <li key={e.name} className="entry">
                <span className="entry__name">{e.name}</span>
                {e.status && <StatusChip status={e.status} daysTaken={e.daysTaken} />}
                {datesKnown && (
                  <span className="entry__dates">
                    <span><span className="entry__label">Released</span> {formatSheetDate(e.releasedOn) || '—'}</span>
                    <span><span className="entry__label">{filledLabel}</span> {formatSheetDate(e.submittedOn) || '—'}</span>
                  </span>
                )}
                {(extra || e.note) && (
                  <div className="entry__extra">
                    {extra}
                    {e.note && <span className="entry__note">{e.note}</span>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {footnote && <p className="component__footnote">{footnote}</p>}
    </details>
  );
}
