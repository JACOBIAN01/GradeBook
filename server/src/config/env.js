import 'dotenv/config';
import path from 'node:path';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const env = Object.freeze({
  port: Number(process.env.PORT || 4000),
  jwtSecret: required('JWT_SECRET'),
  spreadsheetId: required('SPREADSHEET_ID'),
  googleKeyFile: path.resolve(required('GOOGLE_KEY_FILE')),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
});
