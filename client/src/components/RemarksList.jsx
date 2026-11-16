import { isPendingRemark, splitDeductions } from '../lib/remarkFormat.js';

/** Pending lines in graphite; deductions like "(−15)" in red-pen. */
export default function RemarksList({ remarks }) {
  if (remarks.length === 0) return <p className="remarks remarks--empty">No remarks.</p>;
  return (
    <ul className="remarks">
      {remarks.map((line, i) => (
        <li key={i} className={isPendingRemark(line) ? 'remark--pending' : undefined}>
          {splitDeductions(line).map((part, j) => (
            part.deduction
              ? <span key={j} className="remark__deduction">{part.text}</span>
              : <span key={j}>{part.text}</span>
          ))}
        </li>
      ))}
    </ul>
  );
}
