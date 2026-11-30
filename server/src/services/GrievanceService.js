import crypto from 'node:crypto';
import { HttpError } from '../errors/HttpError.js';
import { formatIst } from '../lib/formatIst.js';
import { GRIEVANCE_STATUS } from '../repositories/GrievanceRepository.js';

export const MAX_GRIEVANCE_LENGTH = 1000;
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ALLOWED_STATUSES = Object.values(GRIEVANCE_STATUS);

export class GrievanceService {
  constructor({ grievanceRepository, marksService, now = () => Date.now() }) {
    this.grievanceRepository = grievanceRepository;
    this.marksService = marksService;
    this.now = now;
  }

  async submit(email, rawCategory, rawText) {
    const category = String(rawCategory ?? '').trim();
    const text = String(rawText ?? '').trim();

    if (!text) throw HttpError.badRequest('Describe your grievance before submitting.');
    if (text.length > MAX_GRIEVANCE_LENGTH) {
      throw HttpError.badRequest(`Keep your grievance under ${MAX_GRIEVANCE_LENGTH} characters.`);
    }

    // Category must be one of the student's own enrolled subjects.
    const dashboard = await this.marksService.getDashboard(email);
    if (!dashboard.subjects.some((s) => s.subject === category)) {
      throw HttpError.badRequest('Choose one of your enrolled subjects.');
    }

    const id = this.generateId();
    // Taken from the ID so the sheet's Submitted At always matches it.
    const submittedAt = formatIst(GrievanceService.timestampFromId(id));
    await this.grievanceRepository.append({
      id, category, text, email, name: dashboard.name, urn: dashboard.urn, submittedAt,
    });
    return { id };
  }

  /** The student's own grievances, newest first. */
  async listMine(email) {
    const rows = await this.grievanceRepository.findByEmail(email);
    return rows
      .map((g) => ({ ...g, submittedAt: GrievanceService.timestampFromId(g.id) }))
      .sort((a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0));
  }

  async setStatus(email, rawId, rawStatus) {
    const id = String(rawId ?? '').trim();
    const status = String(rawStatus ?? '').trim();
    if (!ALLOWED_STATUSES.includes(status)) {
      throw HttpError.badRequest(`Status must be ${ALLOWED_STATUSES.join(' or ')}.`);
    }
    const updated = await this.grievanceRepository.updateStatus(id, email, status);
    if (!updated) throw HttpError.notFound('Grievance not found.');
    return { id, status };
  }

  /** "GRV-" + timestamp + 4 random characters, e.g. GRV-1763290000000K7QX */
  generateId() {
    const suffix = Array.from(crypto.randomBytes(4), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
    return `GRV-${this.now()}${suffix}`;
  }

  /** GRV-1763290000000K7QX -> 1763290000000 (ms), or null if the ID has another shape. */
  static timestampFromId(id) {
    const match = /^GRV-(\d{13})/.exec(id);
    return match ? Number(match[1]) : null;
  }
}
