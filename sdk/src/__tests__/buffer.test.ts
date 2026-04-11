import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NetworkBuffer } from '../buffer.js';
import type { ResolvedConfig, TelemetryEvent } from '../types.js';
import { EventType } from '../types.js';

function makeConfig(overrides: Partial<ResolvedConfig> = {}): ResolvedConfig {
  return {
    projectId: 'test',
    endpoint: 'https://api.test/ingest',
    batchInterval: 5_000,
    captureErrors: true,
    maskClasses: [],
    sampleRate: 1.0,
    ...overrides,
  };
}

function makeEvent(id = 'e1'): TelemetryEvent {
  return { eventId: id, timestamp: Date.now(), type: EventType.SESSION_START, data: {} };
}

describe('NetworkBuffer', () => {
  let beaconSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    beaconSpy = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beaconSpy, writable: true, configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('flushes on interval', () => {
    const buf = new NetworkBuffer(makeConfig({ batchInterval: 1_000 }), 'sess1');
    buf.start();
    buf.push(makeEvent());
    expect(beaconSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1_000);
    expect(beaconSpy).toHaveBeenCalledTimes(1);
    buf.stop();
  });

  it('flushes when queue hits max size', async () => {
    const buf = new NetworkBuffer(makeConfig(), 'sess1');
    buf.start();

    for (let i = 0; i < 50; i++) {
      buf.push(makeEvent(`e${i}`));
    }
    // scheduleIdle falls back to setTimeout(cb, 0) in jsdom
    vi.advanceTimersByTime(0);

    expect(beaconSpy).toHaveBeenCalled();
    const payload = JSON.parse(await beaconSpy.mock.calls[0]![1]!.text());
    expect(payload.events.length).toBe(50);
    buf.stop();
  });

  it('sends batchId and sessionId in payload', async () => {
    const buf = new NetworkBuffer(makeConfig(), 'sess-42');
    buf.start();
    buf.push(makeEvent());
    buf.flush();

    const blob = beaconSpy.mock.calls[0]![1]! as Blob;
    const payload = JSON.parse(await blob.text());
    expect(payload.sessionId).toBe('sess-42');
    expect(payload.batchId).toBeTruthy();
    buf.stop();
  });

  it('does not send when queue is empty', () => {
    const buf = new NetworkBuffer(makeConfig(), 'sess1');
    buf.start();
    buf.flush();
    expect(beaconSpy).not.toHaveBeenCalled();
    buf.stop();
  });

  it('falls back to fetch when sendBeacon returns false', () => {
    beaconSpy.mockReturnValue(false);
    const fetchSpy = vi.fn().mockResolvedValue(new Response());
    vi.stubGlobal('fetch', fetchSpy);

    const buf = new NetworkBuffer(makeConfig(), 'sess1');
    buf.start();
    buf.push(makeEvent());
    buf.flush();

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.test/ingest',
      expect.objectContaining({ method: 'POST', keepalive: true }),
    );
    buf.stop();
  });
});
