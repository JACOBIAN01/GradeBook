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
}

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
  Grievance: [['Grievance ID', 'Grievance Category', 'Grievance Text', "Student's email", "Student's Name", "Student's URN"]],
});
