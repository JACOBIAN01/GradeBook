// One-time (safe to re-run) setup of the Grievance tab's Status and Instructor Comment columns.
//   - G1 "Status", H1 "Instructor Comment" headers
//   - Dropdown (Pending / Resolved) on G2:G for instructors
//   - Blank G cells on existing rows are filled with "Pending"; existing values are kept.
//   - B (Category), D (Email) and F (URN) are kept as plain text: any dropdowns or
//     smart chips there are removed (values stay the same).
// Run from /server:  npm run setup:grievances
import { google } from 'googleapis';
import { env } from '../src/config/env.js';
import { GRIEVANCE_TAB } from '../src/config/subjects.js';
import { GRIEVANCE_STATUS } from '../src/repositories/GrievanceRepository.js';

const auth = new google.auth.GoogleAuth({ ...env.google, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
const sheets = google.sheets({ version: 'v4', auth });
const spreadsheetId = env.spreadsheetId;

const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets(properties(sheetId,title,gridProperties))' });
const tab = meta.data.sheets.find((s) => s.properties.title === GRIEVANCE_TAB);
if (!tab) throw new Error(`Tab "${GRIEVANCE_TAB}" not found.`);
const { sheetId, gridProperties } = tab.properties;

// 1. Headers
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: `'${GRIEVANCE_TAB}'!G1:H1`,
  valueInputOption: 'RAW',
  requestBody: { values: [['Status', 'Instructor Comment']] },
});

// 2. Fill blank statuses on rows that have a grievance ID
const rows = (await sheets.spreadsheets.values.get({ spreadsheetId, range: `'${GRIEVANCE_TAB}'!A:G` })).data.values ?? [];
const statusColumn = rows.slice(1).map((r) => [r[0] ? (String(r[6] ?? '').trim() || GRIEVANCE_STATUS.PENDING) : (r[6] ?? '')]);
const filled = rows.slice(1).filter((r) => r[0] && !String(r[6] ?? '').trim()).length;
if (statusColumn.length > 0) {
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${GRIEVANCE_TAB}'!G2:G${rows.length}`,
    valueInputOption: 'RAW',
    requestBody: { values: statusColumn },
  });
}

// 3. Dropdown on the whole Status column (below the header)
await sheets.spreadsheets.batchUpdate({
  spreadsheetId,
  requestBody: {
    requests: [{
      setDataValidation: {
        range: { sheetId, startRowIndex: 1, endRowIndex: gridProperties.rowCount, startColumnIndex: 6, endColumnIndex: 7 },
        rule: {
          condition: { type: 'ONE_OF_LIST', values: Object.values(GRIEVANCE_STATUS).map((v) => ({ userEnteredValue: v })) },
          strict: true,
          showCustomUi: true,
        },
      },
    }],
  },
});

// 4. Plain text in B (Category), D (Email), F (URN): drop dropdowns, and rewrite the values
//    as plain strings, which replaces any smart chips (e.g. email "person" chips).
const PLAIN_COLUMNS = [1, 3, 5]; // B, D, F (0-based)
await sheets.spreadsheets.batchUpdate({
  spreadsheetId,
  requestBody: {
    requests: PLAIN_COLUMNS.map((col) => ({
      setDataValidation: {
        range: { sheetId, startRowIndex: 1, endRowIndex: gridProperties.rowCount, startColumnIndex: col, endColumnIndex: col + 1 },
        // no `rule` = remove validation
      },
    })),
  },
});
if (rows.length > 1) {
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: 'RAW',
      data: PLAIN_COLUMNS.map((col) => {
        const letter = 'ABCDEFGH'[col];
        return {
          range: `'${GRIEVANCE_TAB}'!${letter}2:${letter}${rows.length}`,
          values: rows.slice(1).map((r) => [r[col] ?? '']),
        };
      }),
    },
  });
}

console.log(`Grievance tab ready: headers set, ${filled} blank statuses set to Pending, dropdown on G2:G${gridProperties.rowCount}, B/D/F plain text.`);
