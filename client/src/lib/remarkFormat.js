// Pure helpers that classify remark lines, so RemarksList stays presentational.

// Lines about marks that aren't in yet: "not rolled out yet", "15 marks pending", "will be added later", "Not Graded - …"
const PENDING = /\bpending\b|not rolled out|will be added|^not graded\b/i;

// Deductions written like "(−15)" or "(-4.44)" — en/minus dash or hyphen.
const DEDUCTION = /(\(\s*[−–-]\s*\d+(?:\.\d+)?\s*\))/;

export const isPendingRemark = (line) => PENDING.test(line);

/** Splits a line into [{ text, deduction }] parts so deductions can be highlighted. */
export function splitDeductions(line) {
  return line
    .split(DEDUCTION)
    .filter(Boolean)
    .map((text) => ({ text, deduction: DEDUCTION.test(text) && /^\(/.test(text.trim()) }));
}
