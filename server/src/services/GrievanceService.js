import crypto from 'node:crypto';
import { HttpError } from '../errors/HttpError.js';

export const MAX_GRIEVANCE_LENGTH = 1000;
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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
    await this.grievanceRepository.append({
      id, category, text, email, name: dashboard.name, urn: dashboard.urn,
    });
    return { id };
  }

  /** "GRV-" + timestamp + 4 random characters, e.g. GRV-1763290000000K7QX */
  generateId() {
    const suffix = Array.from(crypto.randomBytes(4), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
    return `GRV-${this.now()}${suffix}`;
  }
}
