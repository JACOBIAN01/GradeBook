import { google } from 'googleapis';

/**
 * Thin wrapper around the Google Sheets API.
 * The only class that knows googleapis exists (Single Responsibility).
 */
export class SheetsClient {
  /** Pass either `credentials` (parsed key JSON) or `keyFile` (path to it). */
  constructor({ credentials, keyFile, spreadsheetId }) {
    const auth = new google.auth.GoogleAuth({
      credentials,
      keyFile,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    this.sheets = google.sheets({ version: 'v4', auth });
    this.spreadsheetId = spreadsheetId;
  }

  /** Returns all rows of a tab as formatted strings (row 0 is the header). */
  async readTab(name) {
    const res = await this.sheets.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: `'${name}'`,
      valueRenderOption: 'FORMATTED_VALUE',
    });
    return res.data.values ?? [];
  }

  /** Writes one value, e.g. updateCell('Grievance', 'G12', 'Resolved'). */
  async updateCell(name, a1, value) {
    await this.sheets.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range: `'${name}'!${a1}`,
      valueInputOption: 'RAW',
      requestBody: { values: [[value]] },
    });
  }

  async appendRow(name, values) {
    await this.sheets.spreadsheets.values.append({
      spreadsheetId: this.spreadsheetId,
      range: `'${name}'!A:A`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [values] },
    });
  }
}
