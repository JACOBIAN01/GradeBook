import { describe, it, expect, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { FakeSheetsClient, sampleTabs } from './fakes/FakeSheetsClient.js';
import { CacheService } from '../src/infra/CacheService.js';
import { UserRepository } from '../src/repositories/UserRepository.js';
import { AuthService } from '../src/services/AuthService.js';

describe('AuthService', () => {
  let auth;

  beforeEach(() => {
    const sheetsClient = new FakeSheetsClient(sampleTabs());
    const userRepository = new UserRepository({ sheetsClient, cache: new CacheService() });
    auth = new AuthService({ userRepository, jwtSecret: 'test-secret' });
  });

  it('issues a token whose subject is the trimmed, lowercased email', async () => {
    const token = await auth.login('  Asha@Example.COM ', '0a1b2');
    expect(auth.verify(token)).toEqual({ email: 'asha@example.com' });
  });

  it('compares passwords as strings, so leading zeros matter', async () => {
    await expect(auth.login('ravi@example.com', '00123')).resolves.toBeTypeOf('string');
    await expect(auth.login('ravi@example.com', '123')).rejects.toMatchObject({ status: 401 });
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const wrongPw = await auth.login('asha@example.com', 'zzzzz').catch((e) => e);
    const noUser = await auth.login('nobody@example.com', '0a1b2').catch((e) => e);
    expect(wrongPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(noUser.message).toBe(wrongPw.message);
  });

  it('rejects empty credentials with 400', async () => {
    await expect(auth.login('', '')).rejects.toMatchObject({ status: 400 });
  });

  it('rejects garbage tokens and tokens signed with another secret', () => {
    const foreign = jwt.sign({ sub: 'asha@example.com' }, 'other-secret');
    expect(() => auth.verify('not-a-token')).toThrow();
    expect(() => auth.verify(foreign)).toThrow();
  });
});
