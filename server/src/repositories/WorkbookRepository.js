import { toRecords, pick } from '../infra/toRecords.js';

/**
 * Reads the AISD workbook (a second spreadsheet). Returns raw records for one student;
 * shaping them for the UI is ComponentsService's job.
 */
export class WorkbookRepository {
  constructor({ sheetsClient, cache, config }) {
    this.sheetsClient = sheetsClient;
    this.cache = cache;
    this.config = config;
  }

  async records(tab) {
    const rows = await this.cache.getOrLoad(`workbook:${tab}`, () => this.sheetsClient.readTab(tab));
    return toRecords(rows);
  }

  /** The workbook's student record for a GradeBook login: match by email, else by URN. */
  async findStudent({ email, urn }) {
    const { tabs, headers } = this.config;
    const students = await this.records(tabs.students);
    const match = (field, value) => value
      && students.find((s) => pick(s, field).toLowerCase() === value.toLowerCase());
    return match(headers.email, email) || match(headers.urn, urn) || null;
  }

  async forStudent(tab, studentId) {
    const rows = await this.records(tab);
    return rows.filter((r) => pick(r, this.config.headers.studentId) === studentId);
  }

  /** Settings from the Admin tab (label in column A, value in column B). */
  async adminSettings() {
    const rows = await this.cache.getOrLoad(
      `workbook:${this.config.tabs.admin}`,
      () => this.sheetsClient.readTab(this.config.tabs.admin),
    );
    const settings = {};
    for (const [name, [labelPrefix, fallback]] of Object.entries(this.config.admin)) {
      const row = rows.find((r) => String(r[0] ?? '').trim().toLowerCase().startsWith(labelPrefix.toLowerCase()));
      const value = Number(row?.[1]);
      settings[name] = Number.isFinite(value) && value > 0 ? value : fallback;
    }
    return settings;
  }
}
