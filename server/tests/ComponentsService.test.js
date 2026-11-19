import { describe, it, expect, beforeEach } from 'vitest';
import { FakeSheetsClient, sampleTabs, sampleWorkbook } from './fakes/FakeSheetsClient.js';
import { CacheService } from '../src/infra/CacheService.js';
import { MarksRepository } from '../src/repositories/MarksRepository.js';
import { WorkbookRepository } from '../src/repositories/WorkbookRepository.js';
import { MarksService } from '../src/services/MarksService.js';
import { ComponentsService } from '../src/services/ComponentsService.js';
import { SUBJECT_TABS } from '../src/config/subjects.js';
import { WORKBOOK } from '../src/config/workbook.js';

describe('ComponentsService', () => {
  let workbookClient;
  let marksService;
  let service;

  beforeEach(() => {
    // Two spreadsheets, as in production: the main marks sheet and the AISD workbook.
    const cache = new CacheService();
    const mainClient = new FakeSheetsClient(sampleTabs());
    workbookClient = new FakeSheetsClient(sampleWorkbook());
    marksService = new MarksService({
      marksRepository: new MarksRepository({ sheetsClient: mainClient, cache, subjectTabs: SUBJECT_TABS }),
    });
    service = new ComponentsService({
      workbookRepository: new WorkbookRepository({ sheetsClient: workbookClient, cache, config: WORKBOOK }),
      marksService,
      config: WORKBOOK,
    });
  });

  it('numbers bi-weekly logs in release order with on-time / delayed / not-submitted', async () => {
    const { biWeeklyLogs } = await service.getAisd('asha@example.com');
    expect(biWeeklyLogs).toEqual([
      { name: 'Log 1', releasedOn: '2026-08-28 03:30', submittedOn: '2026-09-01 12:00', daysTaken: 4.4, status: 'on_time' },
      { name: 'Log 2', releasedOn: '2026-09-11 03:30', submittedOn: '2026-09-22 10:00', daysTaken: 11.3, status: 'delayed' },
      { name: 'Log 3', releasedOn: '2026-09-25 03:30', submittedOn: null, daysTaken: null, status: 'not_submitted' },
    ]);
  });

  it('lists monthly reports by report number with milestone and status', async () => {
    const { monthlyReports } = await service.getAisd('asha@example.com');
    expect(monthlyReports.map((r) => [r.name, r.status])).toEqual([
      ['Report 1 (35%)', 'delayed'],
      ['Report 2 (70%)', 'not_submitted'],
    ]);
    expect(monthlyReports[0]).toMatchObject({ releasedOn: '2026-09-22 03:30', submittedOn: '2026-10-05 09:00', managerReviewed: 'Yes' });
  });

  it('returns manager feedback ratings out of the Admin maximum', async () => {
    const { managerFeedback } = await service.getAisd('asha@example.com');
    expect(managerFeedback).toHaveLength(1);
    expect(managerFeedback[0]).toMatchObject({ name: '35% feedback', accuracy: 'Mostly accurate', submittedOn: '2026-09-30 18:00' });
    expect(managerFeedback[0].ratings[0]).toEqual({ label: 'Work quality', score: 4, outOf: 5 });
    expect(managerFeedback[0].ratings).toHaveLength(5);
  });

  it('sorts feedback by milestone and hides a fill date earlier than its release', async () => {
    workbookClient.tabs['AISD Raw - Manager Feedback'].push(
      ['17', 'Asha Rao', '70%', '2026-09-21 16:56', '2026-07-15 23:59', 'Yes', 'Yes, it is accurate', '5', '5', '5', '5', '5'],
    );
    const { managerFeedback } = await service.getAisd('asha@example.com');
    expect(managerFeedback.map((f) => [f.name, f.submittedOn])).toEqual([
      ['35% feedback', '2026-09-30 18:00'],
      ['70% feedback', null],
    ]);
  });

  it('reads the cutoffs from the Admin tab', async () => {
    const { settings } = await service.getAisd('asha@example.com');
    expect(settings).toEqual({ biWeeklyCutoffDays: 7, monthlyReportCutoffDays: 10, maxRating: 5 });
  });

  it('falls back to the default cutoffs when Admin labels are missing', async () => {
    workbookClient.tabs.Admin = [];
    const { settings } = await service.getAisd('asha@example.com');
    expect(settings).toEqual({ biWeeklyCutoffDays: 7, monthlyReportCutoffDays: 10, maxRating: 5 });
  });

  it('matches by URN when the workbook has no email for the student', async () => {
    // Ravi has an empty email in the workbook but URN002 in both sheets.
    workbookClient.tabs['AISD Raw - Bi-Weekly Logs'].push(['18', 'Ravi Kumar', '2026-08-28 03:30', '2026-08-29 09:00', 'Yes', '1.2', 'Yes']);
    const { biWeeklyLogs } = await service.getAisd('ravi@example.com');
    expect(biWeeklyLogs.at(-1)).toMatchObject({ releasedOn: '2026-08-28 03:30', status: 'on_time' });
  });

  it('shows earlier Google Form logs as plain on-time rows and numbers portal logs after them', async () => {
    workbookClient.tabs['AISD Raw - Bi-Weekly Logs'].push(['18', 'Ravi Kumar', '2026-08-28 03:30', '2026-08-29 09:00', 'Yes', '1.2', 'Yes']);
    const { biWeeklyLogs } = await service.getAisd('ravi@example.com');
    expect(biWeeklyLogs).toEqual([
      { name: 'Log 1', releasedOn: null, submittedOn: null, daysTaken: null, status: 'on_time' },
      { name: 'Log 2', releasedOn: null, submittedOn: null, daysTaken: null, status: 'on_time' },
      expect.objectContaining({ name: 'Log 3', releasedOn: '2026-08-28 03:30', status: 'on_time' }),
    ]);
  });

  it('never returns another student\'s rows', async () => {
    const result = await service.getAisd('asha@example.com');
    expect(JSON.stringify(result)).not.toContain('Someone Else');
    expect(result.biWeeklyLogs).toHaveLength(3);
  });

  it('returns empty lists for a student who is not in the workbook', async () => {
    workbookClient.tabs['AISD Raw - Students'].splice(2, 1); // remove Ravi
    const result = await service.getAisd('ravi@example.com');
    expect(result).toMatchObject({ biWeeklyLogs: [], monthlyReports: [], managerFeedback: [] });
  });

  it('is switched off without a workbook (404), and the dashboard hides details', async () => {
    const off = new ComponentsService({ workbookRepository: null, marksService, config: WORKBOOK });
    expect(off.enabled).toBe(false);
    await expect(off.getAisd('asha@example.com')).rejects.toMatchObject({ status: 404 });
    const dash = await marksService.getDashboard('asha@example.com');
    expect(dash.subjects.every((s) => s.hasDetails === false)).toBe(true);
  });

  it('flags only AISD as having details when enabled', async () => {
    const withDetails = new MarksService({
      marksRepository: marksService.marksRepository, detailSubjects: ['AISD'],
    });
    const dash = await withDetails.getDashboard('asha@example.com');
    expect(dash.subjects.map((s) => [s.subject, s.hasDetails])).toEqual([['AISD', true], ['Economics', false]]);
  });
});
