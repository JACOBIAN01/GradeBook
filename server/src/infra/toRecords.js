/**
 * Turns sheet rows (row 0 = header) into objects keyed by header text.
 *   [['Student ID','Email'], ['17','a@x']]  ->  [{ 'Student ID': '17', Email: 'a@x' }]
 */
export function toRecords(rows) {
  const [header = [], ...data] = rows;
  const keys = header.map((h) => String(h ?? '').trim());
  return data.map((row) => Object.fromEntries(keys.map((k, i) => [k, String(row[i] ?? '').trim()])));
}

/** Value of the first key that starts with `prefix` (case-insensitive), or ''. */
export function pick(record, prefix) {
  const wanted = prefix.toLowerCase();
  const key = Object.keys(record).find((k) => k.toLowerCase().startsWith(wanted));
  return key === undefined ? '' : record[key];
}
