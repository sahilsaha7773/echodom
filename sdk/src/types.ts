export interface TrackerConfig {
  /** Unique project ID from the ingestion backend */
  projectId: string;

  /** Ingestion API endpoint URL */
  endpoint: string;

  /** Flush interval in milliseconds (default: 5000) */
  batchInterval?: number;

  /** Capture unhandled exceptions (default: true) */
  captureErrors?: boolean;

  /** CSS classes whose content should be masked for privacy */
  maskClasses?: string[];

  /** Recording sample rate, 0.0–1.0 (default: 1.0) */
  sampleRate?: number;
}

/** Internal config with all defaults resolved */
export interface ResolvedConfig {
  projectId: string;
  endpoint: string;
  batchInterval: number;
  captureErrors: boolean;
  maskClasses: string[];
  sampleRate: number;
}

export const enum EventType {
  DOM_SNAPSHOT = 'DOM_SNAPSHOT',
  DOM_MUTATION = 'DOM_MUTATION',
  MOUSE_INTERACTION = 'MOUSE_INTERACTION',
  CONSOLE_ERROR = 'CONSOLE_ERROR',
  WEB_VITAL = 'WEB_VITAL',
  UNHANDLED_REJECTION = 'UNHANDLED_REJECTION',
  SESSION_START = 'SESSION_START',
}

export interface TelemetryEvent<T = unknown> {
  eventId: string;
  timestamp: number;
  type: EventType;
  data: T;
}

export interface BatchPayload {
  batchId: string;
  projectId: string;
  sessionId: string;
  events: TelemetryEvent[];
}
