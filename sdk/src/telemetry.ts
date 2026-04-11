import { EventType } from './types.js';
import type { TelemetryEvent, ResolvedConfig } from './types.js';
import type { NetworkBuffer } from './buffer.js';
import { generateId } from './session.js';

/**
 * Hooks into global error handlers and PerformanceObserver
 * to collect RUM telemetry and push events into the buffer.
 */
export class TelemetryCollector {
  private buffer: NetworkBuffer;
  private config: ResolvedConfig;
  private prevOnError: OnErrorEventHandler = null;
  private observers: PerformanceObserver[] = [];

  constructor(config: ResolvedConfig, buffer: NetworkBuffer) {
    this.config = config;
    this.buffer = buffer;
  }

  start(): void {
    if (this.config.captureErrors) {
      this.hookGlobalErrors();
      this.hookUnhandledRejections();
    }
    this.observeWebVitals();
  }

  stop(): void {
    if (this.config.captureErrors) {
      window.onerror = this.prevOnError;
      window.removeEventListener('unhandledrejection', this.onUnhandledRejection);
    }
    for (const obs of this.observers) {
      obs.disconnect();
    }
    this.observers = [];
  }

  // -- Error capture -------------------------------------------------------

  private hookGlobalErrors(): void {
    this.prevOnError = window.onerror;

    window.onerror = (message, source, lineno, colno, error) => {
      this.buffer.push(this.createEvent(EventType.CONSOLE_ERROR, {
        message: String(message),
        source,
        lineno,
        colno,
        stack: error?.stack,
      }));

      // Preserve any previous handler
      if (typeof this.prevOnError === 'function') {
        return this.prevOnError.call(window, message, source, lineno, colno, error);
      }
      return false;
    };
  }

  private hookUnhandledRejections(): void {
    window.addEventListener('unhandledrejection', this.onUnhandledRejection);
  }

  private onUnhandledRejection = (e: PromiseRejectionEvent): void => {
    const reason = e.reason;
    this.buffer.push(this.createEvent(EventType.UNHANDLED_REJECTION, {
      message: reason instanceof Error ? reason.message : String(reason),
      stack: reason instanceof Error ? reason.stack : undefined,
    }));
  };

  // -- Web Vitals ----------------------------------------------------------

  private observeWebVitals(): void {
    this.observe('largest-contentful-paint', (entries) => {
      const last = entries[entries.length - 1];
      if (last) {
        this.buffer.push(this.createEvent(EventType.WEB_VITAL, {
          name: 'LCP',
          value: last.startTime,
        }));
      }
    });

    this.observe('layout-shift', (entries) => {
      let clsValue = 0;
      for (const entry of entries) {
        if (!(entry as PerformanceEntry & { hadRecentInput?: boolean }).hadRecentInput) {
          clsValue += (entry as PerformanceEntry & { value?: number }).value ?? 0;
        }
      }
      if (clsValue > 0) {
        this.buffer.push(this.createEvent(EventType.WEB_VITAL, {
          name: 'CLS',
          value: clsValue,
        }));
      }
    });

    this.observe('event', (entries) => {
      let worstDuration = 0;
      for (const entry of entries) {
        const duration = (entry as PerformanceEntry & { duration: number }).duration;
        if (duration > worstDuration) {
          worstDuration = duration;
        }
      }
      if (worstDuration > 0) {
        this.buffer.push(this.createEvent(EventType.WEB_VITAL, {
          name: 'INP',
          value: worstDuration,
        }));
      }
    }, { durationThreshold: 40 } as PerformanceObserverInit);
  }

  private observe(
    type: string,
    callback: (entries: PerformanceEntryList) => void,
    extraOpts: Partial<PerformanceObserverInit> = {},
  ): void {
    try {
      const observer = new PerformanceObserver((list) => callback(list.getEntries()));
      observer.observe({ type, buffered: true, ...extraOpts } as PerformanceObserverInit);
      this.observers.push(observer);
    } catch {
      // Observer type unsupported in this browser — silently skip
    }
  }

  // -- Helpers -------------------------------------------------------------

  private createEvent<T>(type: EventType, data: T): TelemetryEvent<T> {
    return {
      eventId: generateId(),
      timestamp: Date.now(),
      type,
      data,
    };
  }
}
