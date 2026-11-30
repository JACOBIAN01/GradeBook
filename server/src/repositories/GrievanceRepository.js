import { GRIEVANCE_TAB } from '../config/subjects.js';

export const GRIEVANCE_STATUS = Object.freeze({ PENDING: 'Pending', RESOLVED: 'Resolved' });

// Column positions (0-based) and letters in the Grievance tab.
// A=ID, B=Category, C=Text, D=Email, E=Name, F=URN, G=Status, H=Instructor Comment,
// I=Submitted At (IST text, for instructors; the app reads the time from the ID)
const COL = { id: 0, category: 1, text: 2, email: 3, status: 6, comment: 7 };
const STATUS_COLUMN_LETTER = 'G';

/**
 * Access to the `Grievance` tab. Rows are appended by students; Status can be
 * changed by students (their own rows only) and by instructors in the sheet.
 */
export class GrievanceRepository {
  constructor({ sheetsClient, cache }) {
    this.sheetsClient = sheetsClient;
    this.cache = cache;
  }

  async append({ id, category, text, email, name, urn, submittedAt }) {
    await this.sheetsClient.appendRow(GRIEVANCE_TAB, [
      id, category, text, email, name, urn, GRIEVANCE_STATUS.PENDING, '', submittedAt,
    ]);
    this.cache.invalidate(GRIEVANCE_TAB);
  }

  async findByEmail(email) {
    const rows = await this.cache.getOrLoad(GRIEVANCE_TAB, () => this.sheetsClient.readTab(GRIEVANCE_TAB));
    return rows.slice(1).filter((r) => normalize(r[COL.email]) === email).map(toGrievance);
  }

  /**
   * Updates the status of one grievance, only if it belongs to `email`.
   * Reads the tab fresh (not cached) so the row number is current.
   * Returns false when no such grievance belongs to this student.
   */
  async updateStatus(id, email, status) {
    const rows = await this.sheetsClient.readTab(GRIEVANCE_TAB);
    const index = rows.findIndex((r, i) => i > 0 && cell(r[COL.id]) === id && normalize(r[COL.email]) === email);
    if (index === -1) return false;

    await this.sheetsClient.updateCell(GRIEVANCE_TAB, `${STATUS_COLUMN_LETTER}${index + 1}`, status);
    this.cache.invalidate(GRIEVANCE_TAB);
    return true;
  }
}

function toGrievance(r) {
  const status = cell(r[COL.status]);
  return {
    id: cell(r[COL.id]),
    category: cell(r[COL.category]),
    text: cell(r[COL.text]),
    // Blank (older rows) counts as Pending; anything else the instructor typed is kept as-is.
    status: status || GRIEVANCE_STATUS.PENDING,
    comment: cell(r[COL.comment]),
  };
}

const cell = (value) => String(value ?? '').trim();
const normalize = (value) => cell(value).toLowerCase();
