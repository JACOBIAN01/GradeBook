/**
 * In-memory stand-in for SheetsClient (same readTab/appendRow shape — Liskov Substitution).
 */
export class FakeSheetsClient {
  constructor(tabs = {}) {
    this.tabs = structuredClone(tabs);
    this.readCalls = [];
  }

  async readTab(name) {
    this.readCalls.push(name);
    return structuredClone(this.tabs[name] ?? []);
  }

  async appendRow(name, values) {
    (this.tabs[name] ??= []).push(values);
  }

  /** Supports single-cell A1 refs like "G12". */
  async updateCell(name, a1, value) {
    const [, letters, digits] = /^([A-Z]+)(\d+)$/.exec(a1);
    const col = [...letters].reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0) - 1;
    const row = Number(digits) - 1;
    const rows = (this.tabs[name] ??= []);
    while (rows.length <= row) rows.push([]);
    while (rows[row].length <= col) rows[row].push('');
    rows[row][col] = value;
  }
}

/** A small AISD workbook: student 17 = Asha (late log, missing log, feedback), 18 = Ravi (no rows). */
export const sampleWorkbook = () => ({
  'AISD Raw - Students': [
    ['Student ID', 'Student name', 'Enrollment number', 'Email', 'Google Form logs submitted (forms 1-3)'],
    ['17', 'Asha Rao', 'URN001', 'Asha@Example.com', '0'],
    ['18', 'Ravi Kumar', 'URN002', '', '2'],
  ],
  'AISD Raw - Bi-Weekly Logs': [
    ['Student ID', 'Student name', 'Rolled out on', 'Submitted on (completed_on)', 'Submitted?', 'Days taken', 'On time? (by 11:59 PM on rollout date + cutoff on Admin tab)'],
    ['17', 'Asha Rao', '2026-09-11 03:30', '2026-09-22 10:00', 'Yes', '11.3', 'No'],
    ['17', 'Asha Rao', '2026-08-28 03:30', '2026-09-01 12:00', 'Yes', '4.4', 'Yes'],
    ['17', 'Asha Rao', '2026-09-25 03:30', '', 'No', '', 'No'],
    ['99', 'Someone Else', '2026-08-28 03:30', '2026-08-29 12:00', 'Yes', '1.4', 'Yes'],
  ],
  'AISD Raw - Monthly Reports': [
    ['Student ID', 'Student name', 'Report no.', 'Milestone', 'Status', 'Source', 'Rolled out on', 'Submitted on (completed_on)', 'Days taken', 'On time?', 'Manager reviewed this report?', 'Note'],
    ['17', 'Asha Rao', '2', '70%', 'Not submitted', '', '', '', '', '', '', ''],
    ['17', 'Asha Rao', '1', '35%', 'Submitted', 'Portal', '2026-09-22 03:30', '2026-10-05 09:00', '13.2', 'No', 'Yes', ''],
  ],
  'AISD Raw - Manager Feedback': [
    ['Student ID', 'Student name', 'Milestone (portal label)', 'Rolled out on', 'Submitted on (completed_on)', 'Manager reviewed the report?', 'Manager accuracy answer', 'Work quality (1-5)', 'Collaboration (1-5)', 'Ownership (1-5)', 'Professionalism (1-5)', 'Overall (1-5)'],
    ['17', 'Asha Rao', '35%', '2026-09-22 03:30', '2026-09-30 18:00', 'Yes', 'Mostly accurate', '4', '5', '4', '5', '4'],
  ],
  Admin: [
    ['Admin: key settings'], [], [],
    ['Setting', 'Value'],
    ['Monthly report cutoff (days after rollout)', '10'],
    ['Bi-weekly cutoff (days after rollout date)', '7'],
    ['Highest rating on the manager form', '5'],
  ],
});

const header = (label, max) => ['URN', 'Name', 'Email', `${label} Marks (out of ${max})`, 'Remarks'];

/** A small, realistic sheet: Asha takes AISD + Economics, Ravi takes AISD + SPM. */
export const sampleTabs = () => ({
  users: [
    ['Email', 'Password'],
    ['asha@example.com', '0a1b2'],
    ['ravi@example.com', '00123'],
  ],
  AISD: [
    header('AISD', 95),
    ['URN001', 'Asha Rao', 'asha@example.com', '81.25', '• Strong project work\n• Improve documentation'],
    ['URN002', 'Ravi Kumar', 'ravi@example.com', '', 'Not Graded - submission missing'],
  ],
  PEIE: [header('PEIE', 50)],
  Economics: [
    header('Economics', 30),
    ['URN001', 'Asha Rao', 'asha@example.com', '22.50', 'Good analysis'],
  ],
  Entrepreneurship: [header('Entrepreneurship', 30)],
  Combinatorics: [header('Combinatorics', 30)],
  SPM: [
    header('SPM', 30),
    ['URN002', 'Ravi Kumar', 'ravi@example.com', '19.00', ''],
  ],
  Grievance: [
    ['Grievance ID', 'Grievance Category', 'Grievance Text', "Student's email", "Student's Name", "Student's URN", 'Status', 'Instructor Comment', 'Submitted At'],
    // An older row from before the Status column existed (blank status = Pending).
    ['GRV-1700000000000AAAA', 'AISD', 'Old one', 'asha@example.com', 'Asha Rao', 'URN001'],
    ['GRV-1700000000001BBBB', 'SPM', 'Ravi asks', 'ravi@example.com', 'Ravi Kumar', 'URN002', 'Resolved', 'Rechecked, marks are correct.'],
  ],
});
