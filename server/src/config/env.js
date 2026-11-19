import 'dotenv/config';
import path from 'node:path';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

/**
 * Google credentials come from one of two places:
 *  - GOOGLE_SERVICE_ACCOUNT_JSON: the key file's contents, base64-encoded or raw JSON (Vercel / any host)
 *  - GOOGLE_KEY_FILE: a path to the key file (local development)
 */
function googleCredentials() {
  const inline = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (inline) {
    const text = inline.trim().startsWith('{') ? inline : Buffer.from(inline, 'base64').toString('utf8');
    try {
      return { credentials: JSON.parse(text) };
    } catch {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON or base64-encoded JSON.');
    }
  }
  if (process.env.GOOGLE_KEY_FILE) return { keyFile: path.resolve(process.env.GOOGLE_KEY_FILE) };
  throw new Error('Set GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_KEY_FILE.');
}

export const env = Object.freeze({
  port: Number(process.env.PORT || 4000),
  jwtSecret: required('JWT_SECRET'),
  spreadsheetId: required('SPREADSHEET_ID'),
  google: googleCredentials(),
  // Optional: the AISD workbook with per-form details. Unset = feature switched off.
  workbookSpreadsheetId: process.env.WORKBOOK_SPREADSHEET_ID?.trim() || null,
  // Vercel always serves over HTTPS, so the cookie can be Secure there.
  isProduction: process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL),
});
