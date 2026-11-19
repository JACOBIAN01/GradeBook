import { HttpError } from '../errors/HttpError.js';
import { pick } from '../infra/toRecords.js';

/** One of: on_time, delayed, not_submitted, submitted (submitted but timing unknown). */
const STATUS = Object.freeze({
  ON_TIME: 'on_time', DELAYED: 'delayed', NOT_SUBMITTED: 'not_submitted', SUBMITTED: 'submitted',
});

/**
 * Builds the per-form breakdown of AISD components for one student:
 * every bi-weekly log, monthly report and manager feedback form.
 * On-time / delayed comes from the workbook's own "On time?" column,
 * which already applies the cutoffs from its Admin tab.
 */
export class ComponentsService {
  constructor({ workbookRepository, marksService, config }) {
    this.workbookRepository = workbookRepository; // null when the workbook isn't configured
    this.marksService = marksService;
    this.config = config;
  }

  get enabled() {
    return Boolean(this.workbookRepository);
  }

  async getAisd(email) {
    if (!this.enabled) throw HttpError.notFound('Component details are not available.');
    const repo = this.workbookRepository;
    const { tabs, headers } = this.config;

    let student = await repo.findStudent({ email });
    if (!student) {
      const { urn } = await this.marksService.getDashboard(email);
      student = await repo.findStudent({ urn });
    }

    const settings = await repo.adminSettings();
    if (!student) return { settings, biWeeklyLogs: [], monthlyReports: [], managerFeedback: [] };

    const studentId = pick(student, headers.studentId);
    const googleFormLogs = toNumber(pick(student, headers.googleFormLogs)) ?? 0;
    const [logs, reports, feedback] = await Promise.all([
      repo.forStudent(tabs.biWeeklyLogs, studentId),
      repo.forStudent(tabs.monthlyReports, studentId),
      repo.forStudent(tabs.managerFeedback, studentId),
    ]);

    return {
      settings,
      biWeeklyLogs: this.toLogs(logs, googleFormLogs),
      monthlyReports: this.toReports(reports),
      managerFeedback: this.toFeedback(feedback, settings.maxRating),
    };
  }

  /**
   * Portal logs, numbered after any logs filled on the old Google Form. Those earlier
   * logs have no dates in the workbook and count as on time, so they're shown as one row.
   */
  toLogs(records, googleFormLogs = 0) {
    const h = this.config.headers;
    const earlier = googleFormLogs > 0 ? [{
      name: googleFormLogs === 1 ? 'Log 1 (Google Form)' : `Logs 1–${googleFormLogs} (Google Form)`,
      count: googleFormLogs,
      releasedOn: null,
      submittedOn: null,
      daysTaken: null,
      status: STATUS.ON_TIME,
      note: 'Filled on the earlier Google Form. Dates weren’t recorded; these count as on time.',
    }] : [];

    const portal = [...records]
      .sort((a, b) => pick(a, h.rolledOut).localeCompare(pick(b, h.rolledOut)))
      .map((r, i) => {
        const submitted = isYes(pick(r, h.submitted));
        return {
          name: `Log ${googleFormLogs + i + 1}`,
          releasedOn: pick(r, h.rolledOut) || null,
          submittedOn: submitted ? plausibleFill(pick(r, h.rolledOut), pick(r, h.submittedOn)) : null,
          daysTaken: toNumber(pick(r, h.daysTaken)),
          status: !submitted ? STATUS.NOT_SUBMITTED : isYes(pick(r, h.onTime)) ? STATUS.ON_TIME : STATUS.DELAYED,
        };
      });
    return [...earlier, ...portal];
  }

  toReports(records) {
    const h = this.config.headers;
    return [...records]
      .sort((a, b) => toNumber(pick(a, h.reportNo)) - toNumber(pick(b, h.reportNo)))
      .map((r) => {
        const submitted = pick(r, h.status).toLowerCase() === 'submitted';
        const onTime = pick(r, h.onTime);
        const milestone = pick(r, h.milestone);
        return {
          name: `Report ${pick(r, h.reportNo)}${milestone ? ` (${milestone})` : ''}`,
          releasedOn: pick(r, h.rolledOut) || null,
          submittedOn: submitted ? plausibleFill(pick(r, h.rolledOut), pick(r, h.submittedOn)) : null,
          daysTaken: toNumber(pick(r, h.daysTaken)),
          status: !submitted ? STATUS.NOT_SUBMITTED
            : isYes(onTime) ? STATUS.ON_TIME
              : onTime ? STATUS.DELAYED : STATUS.SUBMITTED,
          managerReviewed: pick(r, h.managerReviewedReport) || null,
          note: pick(r, h.note) || null,
        };
      });
  }

  toFeedback(records, maxRating) {
    const h = this.config.headers;
    const percent = (r) => parseFloat(pick(r, h.milestone)) || Infinity;
    return [...records]
      .sort((a, b) => percent(a) - percent(b) || pick(a, h.rolledOut).localeCompare(pick(b, h.rolledOut)))
      .map((r) => {
        const milestone = pick(r, h.milestone);
        return {
          name: milestone ? `${milestone} feedback` : 'Feedback',
          releasedOn: pick(r, h.rolledOut) || null,
          submittedOn: plausibleFill(pick(r, h.rolledOut), pick(r, h.submittedOn)),
          accuracy: pick(r, h.accuracy) || null,
          ratings: h.ratings
            .map(([label, header]) => ({ label, score: toNumber(pick(r, header)), outOf: maxRating }))
            .filter((x) => x.score !== null),
        };
      });
  }
}

const isYes = (value) => String(value).trim().toLowerCase() === 'yes';

/**
 * Some workbook rows have a fill date earlier than the release date (a data-entry issue).
 * Showing both would be contradictory, so the fill date is hidden in that case.
 * Dates are "YYYY-MM-DD HH:mm", so string order is time order.
 */
function plausibleFill(releasedOn, submittedOn) {
  if (!submittedOn) return null;
  return releasedOn && submittedOn < releasedOn ? null : submittedOn;
}
function toNumber(value) {
  const n = Number(String(value).trim());
  return String(value).trim() !== '' && Number.isFinite(n) ? n : null;
}
