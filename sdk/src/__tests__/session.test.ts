import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getOrCreateSessionId, generateId } from '../session.js';

describe('generateId', () => {
  it('returns a string that looks like a UUID', () => {
    const id = generateId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(10);
  });

  it('generates unique ids', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId()));
    expect(ids.size).toBe(100);
  });
});

describe('getOrCreateSessionId', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('returns the same id within a session', () => {
    const a = getOrCreateSessionId();
    const b = getOrCreateSessionId();
    expect(a).toBe(b);
  });

  it('persists to sessionStorage', () => {
    const id = getOrCreateSessionId();
    expect(sessionStorage.getItem('__echodom_sid')).toBe(id);
  });

  it('survives sessionStorage read failure', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    const id = getOrCreateSessionId();
    expect(typeof id).toBe('string');
    vi.restoreAllMocks();
  });
});
