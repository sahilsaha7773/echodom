import type { TrackerConfig, ResolvedConfig } from './types.js';

const DEFAULTS: Omit<ResolvedConfig, 'projectId' | 'endpoint'> = {
  batchInterval: 5_000,
  captureErrors: true,
  maskClasses: [],
  sampleRate: 1.0,
};

export function resolveConfig(input: TrackerConfig): ResolvedConfig {
  if (!input.projectId) {
    throw new Error('[EchoDom] projectId is required');
  }
  if (!input.endpoint) {
    throw new Error('[EchoDom] endpoint is required');
  }

  const sampleRate = input.sampleRate ?? DEFAULTS.sampleRate;
  if (sampleRate < 0 || sampleRate > 1) {
    throw new Error('[EchoDom] sampleRate must be between 0 and 1');
  }

  return {
    projectId: input.projectId,
    endpoint: input.endpoint.replace(/\/+$/, ''),
    batchInterval: input.batchInterval ?? DEFAULTS.batchInterval,
    captureErrors: input.captureErrors ?? DEFAULTS.captureErrors,
    maskClasses: input.maskClasses ?? [...DEFAULTS.maskClasses],
    sampleRate,
  };
}
