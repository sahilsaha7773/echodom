import type { ResolvedConfig, TelemetryEvent, BatchPayload } from './types.js';
import { generateId } from './session.js';
import { scheduleIdle } from './idle.js';

const MAX_QUEUE_SIZE = 50;
/** sendBeacon / keepalive have a ~64 KiB per-request budget in most browsers */
const MAX_PAYLOAD_BYTES = 60_000;

export class NetworkBuffer {
  private queue: TelemetryEvent[] = [];
  private timerId: ReturnType<typeof setInterval> | null = null;
  private readonly config: ResolvedConfig;
  private readonly sessionId: string;

  constructor(config: ResolvedConfig, sessionId: string) {
    this.config = config;
    this.sessionId = sessionId;
  }

  start(): void {
    this.timerId = setInterval(() => this.flush(), this.config.batchInterval);

    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('pagehide', this.onPageHide);
  }

  push(event: TelemetryEvent): void {
    this.queue.push(event);
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      scheduleIdle(() => this.flush());
    }
  }

  flush(): void {
    if (this.queue.length === 0) return;

    const events = this.queue.splice(0);
    const batches = this.splitBySize(events);
    for (const batch of batches) {
      this.send(batch);
    }
  }

  stop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('pagehide', this.onPageHide);
    this.flush();
  }

  /** Split a list of events into payloads that fit under MAX_PAYLOAD_BYTES */
  private splitBySize(events: TelemetryEvent[]): BatchPayload[] {
    const batches: BatchPayload[] = [];
    let current: TelemetryEvent[] = [];
    let currentSize = 0;

    for (const event of events) {
      const eventSize = JSON.stringify(event).length;
      if (current.length > 0 && currentSize + eventSize > MAX_PAYLOAD_BYTES) {
        batches.push(this.buildPayload(current));
        current = [];
        currentSize = 0;
      }
      current.push(event);
      currentSize += eventSize;
    }

    if (current.length > 0) {
      batches.push(this.buildPayload(current));
    }

    return batches;
  }

  private buildPayload(events: TelemetryEvent[]): BatchPayload {
    return {
      batchId: generateId(),
      projectId: this.config.projectId,
      sessionId: this.sessionId,
      events,
    };
  }

  private send(payload: BatchPayload): void {
    const body = JSON.stringify(payload);
    const blob = new Blob([body], { type: 'application/json' });

    if (navigator.sendBeacon?.(this.config.endpoint, blob)) {
      return;
    }

    fetch(this.config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // Best-effort delivery
    });
  }

  private onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      this.flush();
    }
  };

  private onPageHide = (): void => {
    this.flush();
  };
}
