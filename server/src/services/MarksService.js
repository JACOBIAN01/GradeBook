import { HttpError } from '../errors/HttpError.js';

/** Builds a student's dashboard from their subject rows. */
export class MarksService {
  constructor({ marksRepository }) {
    this.marksRepository = marksRepository;
  }

  async getDashboard(email) {
    const rows = await this.marksRepository.findByEmail(email);
    if (rows.length === 0) throw HttpError.notFound('No marks found for this account yet.');

    const [first] = rows;
    return {
      name: first.name,
      urn: first.urn,
      subjects: rows.map(MarksService.toSubject),
    };
  }

  static toSubject(row) {
    const graded = row.marks !== '';
    return {
      subject: row.subject,
      graded,
      marks: graded ? row.marks : null,
      maxMarks: row.maxMarks,
      remarks: MarksService.splitRemarks(row.remarks),
    };
  }

  /** Remarks are newline-separated bullet lines; strip any leading bullet characters. */
  static splitRemarks(text) {
    return String(text ?? '')
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*[-•*●▪◦]\s*/, '').trim())
      .filter(Boolean);
  }
}
