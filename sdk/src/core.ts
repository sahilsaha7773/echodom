import type { TrackerConfig, ResolvedConfig } from './types.js';
import { EventType } from './types.js';
import { resolveConfig } from './config.js';
import { getOrCreateSessionId, generateId } from './session.js';
import { NetworkBuffer } from './buffer.js';
import { TelemetryCollector } from './telemetry.js';
import { ReplayEngine } from './replay.js';

interface SDKState {
  config: ResolvedConfig;
  sessionId: string;
  buffer: NetworkBuffer;
  telemetry: TelemetryCollector;
  replay: ReplayEngine;
}

let state: SDKState | null = null;

/**
 * Initialize the EchoDom SDK. Idempotent — calling init() again
 * while already running will shut down the previous session first.
 */
export function init(config: TrackerConfig): void {
  if (state) {
    shutdown();
  }

  const resolved = resolveConfig(config);

  // Apply sample rate: if this session isn't sampled, bail out early
  if (resolved.sampleRate < 1 && Math.random() > resolved.sampleRate) {
    if (typeof console !== 'undefined') {
      console.debug('[EchoDom] Session not sampled, SDK inactive');
    }
    return;
  }

  const sessionId = getOrCreateSessionId();
  const buffer = new NetworkBuffer(resolved, sessionId);

  const telemetry = new TelemetryCollector(resolved, buffer);
  const replay = new ReplayEngine(resolved, buffer);

  state = { config: resolved, sessionId, buffer, telemetry, replay };

  buffer.start();
  telemetry.start();
  void replay.start();

  // Push a session-start event so the backend knows when recording began
  buffer.push({
    eventId: generateId(),
    timestamp: Date.now(),
    type: EventType.SESSION_START,
    data: {
      url: location.href,
      userAgent: navigator.userAgent,
      screenWidth: screen.width,
      screenHeight: screen.height,
    },
  });

  if (typeof console !== 'undefined') {
    console.debug(`[EchoDom] Initialized — session ${sessionId}`);
  }
}

/** Force-flush all buffered events immediately */
export function flush(): void {
  state?.buffer.flush();
}

/** Tear down the SDK: flush remaining events and remove all hooks */
export function shutdown(): void {
  if (!state) return;

  state.replay.stop();
  state.telemetry.stop();
  state.buffer.stop();
  
  state = null;
}

/** Returns the current session ID, or null if not initialized */
export function getSessionId(): string | null {
  return state?.sessionId ?? null;
}
