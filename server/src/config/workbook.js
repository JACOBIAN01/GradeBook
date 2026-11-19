// The AISD workbook (a separate spreadsheet) that holds one row per bi-weekly log,
// monthly report and manager feedback form. Tab names and header labels live here so a
// rename in the workbook is a one-line change (Open/Closed).
// Header values are matched by PREFIX, so "On time?" matches "On time? (by 11:59 PM …)".
export const WORKBOOK = Object.freeze({
  subject: 'AISD', // the GradeBook subject these details belong to

  tabs: {
    students: 'AISD Raw - Students',
    biWeeklyLogs: 'AISD Raw - Bi-Weekly Logs',
    monthlyReports: 'AISD Raw - Monthly Reports',
    managerFeedback: 'AISD Raw - Manager Feedback',
    admin: 'Admin',
  },

  headers: {
    studentId: 'Student ID',
    email: 'Email',
    urn: 'Enrollment number',
    // Logs filled on the old Google Form before the portal: counted, but with no dates.
    googleFormLogs: 'Google Form logs submitted',
    rolledOut: 'Rolled out on',
    submittedOn: 'Submitted on',
    submitted: 'Submitted?',
    daysTaken: 'Days taken',
    onTime: 'On time?',
    reportNo: 'Report no.',
    milestone: 'Milestone',
    status: 'Status',
    managerReviewedReport: 'Manager reviewed this report?',
    note: 'Note',
    accuracy: 'Manager accuracy answer',
    ratings: [
      ['Work quality', 'Work quality (1-5)'],
      ['Collaboration', 'Collaboration (1-5)'],
      ['Ownership', 'Ownership (1-5)'],
      ['Professionalism', 'Professionalism (1-5)'],
      ['Overall', 'Overall (1-5)'],
    ],
  },

  // Admin tab: label (prefix) -> default used if the label is missing.
  admin: {
    biWeeklyCutoffDays: ['Bi-weekly cutoff', 7],
    monthlyReportCutoffDays: ['Monthly report cutoff', 10],
    maxRating: ['Highest rating on the manager form', 5],
  },
});
