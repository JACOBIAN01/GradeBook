// One-time (safe to re-run) setup of the Grievance tab's Status and Instructor Comment columns.
//   - G1 "Status", H1 "Instructor Comment" headers
//   - Dropdown (Pending / Resolved) on G2:G for instructors
//   - Blank G cells on existing rows are filled with "Pending"; existing values are kept.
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

console.log(`Grievance tab ready: headers set, ${filled} blank statuses set to Pending, dropdown on G2:G${gridProperties.rowCount}.`);
