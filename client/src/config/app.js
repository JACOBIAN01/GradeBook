// Single source of truth for branding. Components read from here — nothing is hardcoded.
const appName = 'GradeBook';
const batchLabel = '5th Semester Internship Batch';
const instituteName = 'NST-ADYPU';

export const APP_CONFIG = Object.freeze({
  appName,
  batchLabel,
  instituteName,
  subtitle: `${batchLabel} · ${instituteName}`,
  pageTitle: `${appName} | ${batchLabel} | ${instituteName}`,
  grievanceMaxLength: 1000,
});
