import { USERS_TAB } from '../config/subjects.js';

/** Reads the `users` tab. Never exposed through any endpoint. */
export class UserRepository {
  constructor({ sheetsClient, cache }) {
    this.sheetsClient = sheetsClient;
    this.cache = cache;
  }

  async findByEmail(email) {
    const rows = await this.cache.getOrLoad(USERS_TAB, () => this.sheetsClient.readTab(USERS_TAB));
    const row = rows.slice(1).find((r) => normalize(r[0]) === email);
    return row ? { email, password: String(row[1] ?? '').trim() } : null;
  }
}

const normalize = (value) => String(value ?? '').trim().toLowerCase();
