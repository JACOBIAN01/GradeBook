const LABELS = {
  on_time: 'On time',
  delayed: 'Delayed',
  not_submitted: 'Not submitted',
  submitted: 'Submitted',
};

/** On time = ink, delayed = red pen, not submitted = graphite dashed. */
export default function StatusChip({ status, daysTaken }) {
  const extra = status === 'delayed' && daysTaken != null ? ` · took ${daysTaken} days` : '';
  return <span className={`chip chip--${status}`}>{LABELS[status] ?? status}{extra}</span>;
}
