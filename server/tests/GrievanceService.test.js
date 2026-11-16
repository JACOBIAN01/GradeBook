import { describe, it, expect, beforeEach } from 'vitest';
import { FakeSheetsClient, sampleTabs } from './fakes/FakeSheetsClient.js';
import { CacheService } from '../src/infra/CacheService.js';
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
      grievanceRepository: new GrievanceRepository({ sheetsClient }),
      marksService,
      now: () => 1763290000000,
    });
  });

  it('appends a row with ID, category, text and the student\'s details', async () => {
    const { id } = await service.submit('asha@example.com', 'AISD', '  Please recheck Q3  ');
    expect(id).toMatch(/^GRV-1763290000000[A-Z0-9]{4}$/);
    const rows = sheetsClient.tabs.Grievance;
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual([id, 'AISD', 'Please recheck Q3', 'asha@example.com', 'Asha Rao', 'URN001']);
  });

  it('rejects a subject the student is not enrolled in', async () => {
    await expect(service.submit('asha@example.com', 'SPM', 'text')).rejects.toMatchObject({ status: 400 });
    expect(sheetsClient.tabs.Grievance).toHaveLength(1);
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
