// One-time (safe to re-run) setup of the Grievance tab's Status, Instructor Comment and Submitted At columns.
//   - G1 "Status", H1 "Instructor Comment", I1 "Submitted At" headers. Stops before changing
//     anything if column I is already used for something else.
//   - Dropdown (Pending / Resolved) on G2:G for instructors
//   - Blank G cells on existing rows are filled with "Pending"; existing values are kept.
//   - Blank I cells are filled with the IST time from the grievance ID; existing values are kept.
//   - B (Category), D (Email) and F (URN) are kept as plain text: any dropdowns or
//     smart chips there are removed (values stay the same).
//   - Status colours on G: Pending = soft amber, Resolved = soft green (conditional formatting).
// Run from /server:  npm run setup:grievances
import { google } from 'googleapis';
import { env } from '../src/config/env.js';
import { GRIEVANCE_TAB } from '../src/config/subjects.js';
import { formatIst } from '../src/lib/formatIst.js';
import { GRIEVANCE_STATUS } from '../src/repositories/GrievanceRepository.js';
import { GrievanceService } from '../src/services/GrievanceService.js';

const SUBMITTED_AT_HEADER = 'Submitted At';
const SUBMITTED_AT_COL = 8; // I (0-based)

const auth = new google.auth.GoogleAuth({ ...env.google, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
const sheets = google.sheets({ version: 'v4', auth });
const spreadsheetId = env.spreadsheetId;

const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets(properties(sheetId,title,gridProperties))' });
const tab = meta.data.sheets.find((s) => s.properties.title === GRIEVANCE_TAB);
if (!tab) throw new Error(`Tab "${GRIEVANCE_TAB}" not found.`);
const { sheetId, gridProperties } = tab.properties;

// 0. Read the tab and make sure column I is free (or already ours) before changing anything.
//    Reads the whole tab, so it also works when the sheet has fewer than 9 columns.
const rows = (await sheets.spreadsheets.values.get({ spreadsheetId, range: `'${GRIEVANCE_TAB}'` })).data.values ?? [];
const submittedAtCell = (r) => String(r?.[SUBMITTED_AT_COL] ?? '').trim();
const currentHeader = submittedAtCell(rows[0]);
if (currentHeader && currentHeader !== SUBMITTED_AT_HEADER) {
  throw new Error(`Column I is already used for "${currentHeader}". Nothing was changed.`);
}
if (!currentHeader && rows.slice(1).some(submittedAtCell)) {
  throw new Error('Column I has data but no header. Nothing was changed.');
}
const missingColumns = SUBMITTED_AT_COL + 1 - gridProperties.columnCount;
if (missingColumns > 0) {
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ appendDimension: { sheetId, dimension: 'COLUMNS', length: missingColumns } }] },
  });
}

// 1. Headers
await sheets.spreadsheets.values.update({
  spreadsheetId,
  range: `'${GRIEVANCE_TAB}'!G1:I1`,
  valueInputOption: 'RAW',
  requestBody: { values: [['Status', 'Instructor Comment', SUBMITTED_AT_HEADER]] },
});

// 2. Fill blank statuses on rows that have a grievance ID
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

// 2b. Fill blank Submitted At cells from the time in the grievance ID
const submittedAtColumn = rows.slice(1).map((r) => {
  const current = r[SUBMITTED_AT_COL] ?? '';
  if (submittedAtCell(r)) return [current];
  const ms = GrievanceService.timestampFromId(String(r[0] ?? '').trim());
  return [ms === null ? current : formatIst(ms)];
});
const timesFilled = rows.slice(1).filter((r, i) => !submittedAtCell(r) && submittedAtColumn[i][0]).length;
if (timesFilled > 0) {
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${GRIEVANCE_TAB}'!I2:I${rows.length}`,
    valueInputOption: 'RAW',
    requestBody: { values: submittedAtColumn },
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

// 5. Status colours. Remove this script's earlier rules (same column + same status text),
//    then add them fresh, so re-running never stacks duplicates.
const STATUS_STYLES = {
  [GRIEVANCE_STATUS.PENDING]: { bg: '#FEF3D7', fg: '#8A5300' },  // soft amber
  [GRIEVANCE_STATUS.RESOLVED]: { bg: '#E3F4E8', fg: '#1E6B3A' }, // soft green
};
const rgb = (hex) => ({
  red: parseInt(hex.slice(1, 3), 16) / 255,
  green: parseInt(hex.slice(3, 5), 16) / 255,
  blue: parseInt(hex.slice(5, 7), 16) / 255,
});
const existing = (await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets(properties(sheetId),conditionalFormats)' }))
  .data.sheets.find((s) => s.properties.sheetId === sheetId).conditionalFormats ?? [];
const ours = existing
  .map((rule, index) => ({ rule, index }))
  .filter(({ rule }) => rule.ranges?.some((r) => r.startColumnIndex === 6 && r.endColumnIndex === 7)
    && rule.booleanRule?.condition?.type === 'TEXT_EQ'
    && Object.keys(STATUS_STYLES).includes(rule.booleanRule.condition.values?.[0]?.userEnteredValue))
  .map(({ index }) => index)
  .sort((a, b) => b - a); // delete from the end so indexes stay valid
const statusRange = { sheetId, startRowIndex: 1, endRowIndex: gridProperties.rowCount, startColumnIndex: 6, endColumnIndex: 7 };
await sheets.spreadsheets.batchUpdate({
  spreadsheetId,
  requestBody: {
    requests: [
      ...ours.map((index) => ({ deleteConditionalFormatRule: { sheetId, index } })),
      ...Object.entries(STATUS_STYLES).map(([status, { bg, fg }], index) => ({
        addConditionalFormatRule: {
          index,
          rule: {
            ranges: [statusRange],
            booleanRule: {
              condition: { type: 'TEXT_EQ', values: [{ userEnteredValue: status }] },
              format: { backgroundColor: rgb(bg), textFormat: { foregroundColor: rgb(fg), bold: true } },
            },
          },
        },
      })),
    ],
  },
});

console.log(`Grievance tab ready: headers set, ${filled} blank statuses set to Pending, ${timesFilled} blank Submitted At cells filled, dropdown on G2:G${gridProperties.rowCount}, B/D/F plain text, status colours on G.`);
