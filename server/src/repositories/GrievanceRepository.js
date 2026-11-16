import { GRIEVANCE_TAB } from '../config/subjects.js';

/**
 * Append-only access to the `Grievance` tab.
 * Columns: A=ID, B=Category, C=Text, D=Email, E=Name, F=URN.
 */
export class GrievanceRepository {
  constructor({ sheetsClient }) {
    this.sheetsClient = sheetsClient;
  }

  async append({ id, category, text, email, name, urn }) {
    await this.sheetsClient.appendRow(GRIEVANCE_TAB, [id, category, text, email, name, urn]);
  }
}
