import type { ResolvedConfig, TelemetryEvent } from './types.js';
import { EventType } from './types.js';
import type { NetworkBuffer } from './buffer.js';
import { generateId } from './session.js';

type RRWebEvent = { type: number; timestamp: number; data: unknown };
type StopFn = () => void;

/**
 * Thin wrapper around rrweb's `record()` that maps DOM snapshots
 * and incremental mutations into the shared event buffer.
 *
 * rrweb is loaded dynamically so the SDK still compiles even if
 * rrweb's CJS/ESM wiring doesn't match the host bundler exactly.
 */
export class ReplayEngine {
  private stopFn: StopFn | undefined;
  private buffer: NetworkBuffer;
  private config: ResolvedConfig;

  constructor(config: ResolvedConfig, buffer: NetworkBuffer) {
    this.config = config;
    this.buffer = buffer;
  }

  async start(): Promise<void> {
    let rrweb: { record: (opts: Record<string, unknown>) => StopFn | undefined };
    try {
      rrweb = await import('rrweb') as typeof rrweb;
    } catch (err) {
      console.warn('[EchoDom] rrweb could not be loaded — replay disabled', err);
      return;
    }

    this.stopFn = rrweb.record({
      emit: (event: RRWebEvent) => {
        this.buffer.push(this.toTelemetryEvent(event));
      },
      maskTextClass: this.config.maskClasses.length > 0
        ? new RegExp(this.config.maskClasses.join('|'))
        : undefined,
      maskAllInputs: this.config.maskClasses.length > 0,
    }) ?? undefined;
  }

  stop(): void {
    this.stopFn?.();
    this.stopFn = undefined;
  }

  private toTelemetryEvent(rrwebEvent: RRWebEvent): TelemetryEvent<RRWebEvent> {
    // rrweb type 2 = FullSnapshot, 3 = IncrementalSnapshot
    const type = rrwebEvent.type === 2
      ? EventType.DOM_SNAPSHOT
      : EventType.DOM_MUTATION;

    return {
      eventId: generateId(),
      timestamp: rrwebEvent.timestamp,
      type,
      data: rrwebEvent,
    };
  }
}
