import { describe, it, expect, beforeEach } from 'vitest';
import { FakeSheetsClient, sampleTabs } from './fakes/FakeSheetsClient.js';
import { CacheService } from '../src/infra/CacheService.js';
import { formatIst } from '../src/lib/formatIst.js';
import { MarksRepository } from '../src/repositories/MarksRepository.js';
import { GrievanceRepository } from '../src/repositories/GrievanceRepository.js';
import { MarksService } from '../src/services/MarksService.js';
import { GrievanceService, MAX_GRIEVANCE_LENGTH } from '../src/services/GrievanceService.js';
import { SUBJECT_TABS } from '../src/config/subjects.js';

describe('GrievanceService', () => {
  let sheetsClient;
  let service;

  beforeEach(() => {
    sheetsClient = new FakeSheetsClient(sampleTabs());
    const cache = new CacheService();
    const marksService = new MarksService({
      marksRepository: new MarksRepository({ sheetsClient, cache, subjectTabs: SUBJECT_TABS }),
    });
    service = new GrievanceService({
      grievanceRepository: new GrievanceRepository({ sheetsClient, cache }),
      marksService,
      now: () => 1763290000000,
    });
  });

  const lastRow = () => sheetsClient.tabs.Grievance.at(-1);

  describe('submit', () => {
    it('appends a Pending row with the student\'s details, an empty comment and the IST time', async () => {
      const { id } = await service.submit('asha@example.com', 'AISD', '  Please recheck Q3  ');
      expect(id).toMatch(/^GRV-1763290000000[A-Z0-9]{4}$/);
      expect(lastRow()).toEqual([id, 'AISD', 'Please recheck Q3', 'asha@example.com', 'Asha Rao', 'URN001', 'Pending', '', '2025-11-16 16:16']);
    });

    it('rejects a subject the student is not enrolled in', async () => {
      const before = sheetsClient.tabs.Grievance.length;
      await expect(service.submit('asha@example.com', 'SPM', 'text')).rejects.toMatchObject({ status: 400 });
      expect(sheetsClient.tabs.Grievance).toHaveLength(before);
    });

    it('requires text', async () => {
      await expect(service.submit('asha@example.com', 'AISD', '   ')).rejects.toMatchObject({ status: 400 });
    });

    it('enforces the 1000-character limit', async () => {
      const ok = 'a'.repeat(MAX_GRIEVANCE_LENGTH);
      await expect(service.submit('asha@example.com', 'AISD', ok)).resolves.toHaveProperty('id');
      await expect(service.submit('asha@example.com', 'AISD', ok + 'a')).rejects.toMatchObject({ status: 400 });
    });

    it('generates distinct IDs for the same timestamp', () => {
      const ids = new Set(Array.from({ length: 50 }, () => service.generateId()));
      expect(ids.size).toBeGreaterThan(45);
    });
  });

  describe('formatIst', () => {
    it('rolls over to the next day at midnight IST, shown as 00:00', () => {
      expect(formatIst(Date.UTC(2025, 11, 31, 18, 29))).toBe('2025-12-31 23:59');
      expect(formatIst(Date.UTC(2025, 11, 31, 18, 30))).toBe('2026-01-01 00:00');
    });
  });

  describe('listMine', () => {
    it('returns only the student\'s own grievances, blank status as Pending', async () => {
      const list = await service.listMine('asha@example.com');
      expect(list).toEqual([
        expect.objectContaining({ id: 'GRV-1700000000000AAAA', status: 'Pending', comment: '', submittedAt: 1700000000000 }),
      ]);
    });

    it('includes the instructor comment and sorts newest first', async () => {
      await service.submit('ravi@example.com', 'SPM', 'Second one');
      const list = await service.listMine('ravi@example.com');
      expect(list.map((g) => g.text)).toEqual(['Second one', 'Ravi asks']);
      expect(list[1]).toMatchObject({ status: 'Resolved', comment: 'Rechecked, marks are correct.' });
    });

    it('shows a new grievance immediately (cache is invalidated on append)', async () => {
      await service.listMine('asha@example.com'); // warms the cache
      await service.submit('asha@example.com', 'AISD', 'Fresh');
      expect((await service.listMine('asha@example.com')).map((g) => g.text)).toContain('Fresh');
    });
  });

  describe('setStatus', () => {
    it('updates column G of the student\'s own row, both ways', async () => {
      await service.setStatus('asha@example.com', 'GRV-1700000000000AAAA', 'Resolved');
      expect(sheetsClient.tabs.Grievance[1][6]).toBe('Resolved');
      await service.setStatus('asha@example.com', 'GRV-1700000000000AAAA', 'Pending');
      expect(sheetsClient.tabs.Grievance[1][6]).toBe('Pending');
    });

    it('is visible right away even after a cached read', async () => {
      await service.listMine('asha@example.com');
      await service.setStatus('asha@example.com', 'GRV-1700000000000AAAA', 'Resolved');
      expect((await service.listMine('asha@example.com'))[0].status).toBe('Resolved');
    });

    it('returns 404 for another student\'s grievance and leaves it unchanged', async () => {
      await expect(service.setStatus('asha@example.com', 'GRV-1700000000001BBBB', 'Pending'))
        .rejects.toMatchObject({ status: 404 });
      expect(sheetsClient.tabs.Grievance[2][6]).toBe('Resolved');
    });

    it('rejects statuses other than Pending or Resolved', async () => {
      await expect(service.setStatus('asha@example.com', 'GRV-1700000000000AAAA', 'Closed'))
        .rejects.toMatchObject({ status: 400 });
    });

    it('never touches Submitted At', async () => {
      const { id } = await service.submit('asha@example.com', 'AISD', 'Please recheck');
      await service.setStatus('asha@example.com', id, 'Resolved');
      expect(lastRow().slice(6)).toEqual(['Resolved', '', '2025-11-16 16:16']);
    });

    it('never touches the instructor comment', async () => {
      await service.setStatus('ravi@example.com', 'GRV-1700000000001BBBB', 'Pending');
      expect(sheetsClient.tabs.Grievance[2][7]).toBe('Rechecked, marks are correct.');
    });
  });
});
