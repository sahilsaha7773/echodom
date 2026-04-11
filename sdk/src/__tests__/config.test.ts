import { describe, it, expect } from 'vitest';
import { resolveConfig } from '../config.js';

describe('resolveConfig', () => {
  const minimal = { projectId: 'p1', endpoint: 'https://api.test/ingest' };

  it('merges defaults for omitted optional fields', () => {
    const cfg = resolveConfig(minimal);
    expect(cfg.batchInterval).toBe(5_000);
    expect(cfg.captureErrors).toBe(true);
    expect(cfg.maskClasses).toEqual([]);
    expect(cfg.sampleRate).toBe(1.0);
  });

  it('strips trailing slashes from endpoint', () => {
    const cfg = resolveConfig({ ...minimal, endpoint: 'https://api.test/ingest///' });
    expect(cfg.endpoint).toBe('https://api.test/ingest');
  });

  it('preserves user-supplied values', () => {
    const cfg = resolveConfig({
      ...minimal,
      batchInterval: 2_000,
      captureErrors: false,
      maskClasses: ['pii'],
      sampleRate: 0.5,
    });
    expect(cfg.batchInterval).toBe(2_000);
    expect(cfg.captureErrors).toBe(false);
    expect(cfg.maskClasses).toEqual(['pii']);
    expect(cfg.sampleRate).toBe(0.5);
  });

  it('throws when projectId is missing', () => {
    expect(() => resolveConfig({ projectId: '', endpoint: 'https://x' })).toThrow('projectId');
  });

  it('throws when endpoint is missing', () => {
    expect(() => resolveConfig({ projectId: 'p1', endpoint: '' })).toThrow('endpoint');
  });

  it('throws when sampleRate is out of range', () => {
    expect(() => resolveConfig({ ...minimal, sampleRate: 1.5 })).toThrow('sampleRate');
    expect(() => resolveConfig({ ...minimal, sampleRate: -0.1 })).toThrow('sampleRate');
  });
});
