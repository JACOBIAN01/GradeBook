const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Sheet dates look like "2026-08-28 03:30" (already in IST). Format them as written,
 * with no timezone conversion: "28 Aug 2026, 3:30 AM". Unknown shapes are returned unchanged.
 */
export function formatSheetDate(value) {
  if (!value) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(value);
  if (!m) return value;
  const [, y, mo, d, h, min] = m;
  const date = `${Number(d)} ${MONTHS[Number(mo) - 1]} ${y}`;
  if (h === undefined) return date;
  const hour = Number(h);
  return `${date}, ${hour % 12 || 12}:${min} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Epoch ms -> "19 Nov 2026" in the viewer's local time. */
export function formatDay(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
