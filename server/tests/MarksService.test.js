import { describe, it, expect, beforeEach } from 'vitest';
import { FakeSheetsClient, sampleTabs } from './fakes/FakeSheetsClient.js';
import { CacheService } from '../src/infra/CacheService.js';
import { MarksRepository } from '../src/repositories/MarksRepository.js';
import { MarksService } from '../src/services/MarksService.js';
import { SUBJECT_TABS } from '../src/config/subjects.js';

describe('MarksService', () => {
  let sheetsClient;
  let service;

  beforeEach(() => {
    sheetsClient = new FakeSheetsClient(sampleTabs());
    const marksRepository = new MarksRepository({
      sheetsClient, cache: new CacheService(), subjectTabs: SUBJECT_TABS,
    });
    service = new MarksService({ marksRepository });
  });

  it('returns name, URN and only the subjects the student is enrolled in', async () => {
    const dash = await service.getDashboard('asha@example.com');
    expect(dash.name).toBe('Asha Rao');
    expect(dash.urn).toBe('URN001');
    expect(dash.subjects.map((s) => s.subject)).toEqual(['AISD', 'Economics']);
  });

  it('never includes another student\'s rows', async () => {
    const dash = await service.getDashboard('asha@example.com');
    expect(JSON.stringify(dash)).not.toContain('Ravi');
  });

  it('reads max marks from the header instead of hardcoding them', async () => {
    const dash = await service.getDashboard('asha@example.com');
    expect(dash.subjects[0]).toMatchObject({ marks: '81.25', maxMarks: 95, graded: true });
    expect(dash.subjects[1]).toMatchObject({ marks: '22.50', maxMarks: 30 });
  });

  it('marks blank scores as not graded and keeps the remark text', async () => {
    const dash = await service.getDashboard('ravi@example.com');
    const aisd = dash.subjects.find((s) => s.subject === 'AISD');
    expect(aisd).toMatchObject({ graded: false, marks: null });
    expect(aisd.remarks).toEqual(['Not Graded - submission missing']);
  });

  it('splits remarks into lines and strips bullet characters', async () => {
    const dash = await service.getDashboard('asha@example.com');
    expect(dash.subjects[0].remarks).toEqual(['Strong project work', 'Improve documentation']);
    const spm = (await service.getDashboard('ravi@example.com')).subjects.find((s) => s.subject === 'SPM');
    expect(spm.remarks).toEqual([]);
  });

  it('throws 404 for an account with no subject rows', async () => {
    await expect(service.getDashboard('nobody@example.com')).rejects.toMatchObject({ status: 404 });
  });

  it('caches tab reads between requests', async () => {
    await service.getDashboard('asha@example.com');
    await service.getDashboard('ravi@example.com');
    expect(sheetsClient.readCalls.filter((t) => t === 'AISD')).toHaveLength(1);
  });

  it('parses "(out of N)" headers', () => {
    expect(MarksRepository.parseMaxMarks('AISD Marks (out of 95)')).toBe(95);
    expect(MarksRepository.parseMaxMarks('Marks (Out Of 12.5)')).toBe(12.5);
    expect(MarksRepository.parseMaxMarks('Marks')).toBeNull();
  });
});
