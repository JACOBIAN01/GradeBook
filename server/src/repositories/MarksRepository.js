/**
 * Reads the subject tabs. Column layout: A=URN, B=Name, C=Email, D=Marks, E=Remarks.
 * Returns only rows whose email matches — callers never see other students.
 */
export class MarksRepository {
  constructor({ sheetsClient, cache, subjectTabs }) {
    this.sheetsClient = sheetsClient;
    this.cache = cache;
    this.subjectTabs = subjectTabs;
  }

  async findByEmail(email) {
    const tabs = await Promise.all(this.subjectTabs.map((tab) => this.readSubject(tab, email)));
    return tabs.filter(Boolean);
  }

  async readSubject(tab, email) {
    const rows = await this.cache.getOrLoad(tab, () => this.sheetsClient.readTab(tab));
    const [header = [], ...data] = rows;
    const row = data.find((r) => String(r[2] ?? '').trim().toLowerCase() === email);
    if (!row) return null;

    return {
      subject: tab,
      urn: cell(row[0]),
      name: cell(row[1]),
      marks: cell(row[3]),
      maxMarks: MarksRepository.parseMaxMarks(header[3]),
      remarks: cell(row[4]),
    };
  }

  /** "AISD Marks (out of 95)" -> 95 ; returns null if the header has no "(out of N)". */
  static parseMaxMarks(headerText) {
    const match = /\(\s*out\s+of\s+(\d+(?:\.\d+)?)\s*\)/i.exec(String(headerText ?? ''));
    return match ? Number(match[1]) : null;
  }
}

const cell = (value) => String(value ?? '').trim();
