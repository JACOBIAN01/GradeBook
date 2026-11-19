import RemarksList from './RemarksList.jsx';

/** One subject, drawn like a marked answer sheet: margin line, remarks, red-pen score. */
export default function SubjectCard({ subject, children }) {
  const { subject: name, graded, marks, maxMarks, remarks } = subject;
  const label = graded
    ? `${name}: ${marks} out of ${maxMarks ?? 'unknown'}`
    : `${name}: not graded`;

  return (
    <article className="paper sheet" aria-label={label}>
      <h2 className="sheet__title">{name}</h2>

      <div className={graded ? 'score' : 'score score--pending'} aria-hidden="true">
        {graded ? (
          <>
            <svg className="score__ring" viewBox="0 0 160 90" preserveAspectRatio="none">
              <path
                pathLength="1"
                d="M118 10 C 150 14, 158 42, 146 62 C 132 84, 64 88, 30 76 C 4 66, 2 38, 22 22 C 44 6, 98 4, 132 14"
              />
            </svg>
            <span className="score__value">{marks}</span>
            <span className="score__max">/ {maxMarks ?? '—'}</span>
          </>
        ) : (
          <span className="score__pending">Not Graded</span>
        )}
      </div>

      <div className="sheet__body">
        <RemarksList remarks={remarks} />
      </div>

      {/* Optional extra content spanning the full card width, e.g. AISD form details. */}
      {children && <div className="sheet__details">{children}</div>}
    </article>
  );
}
