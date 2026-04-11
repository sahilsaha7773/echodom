export { init, flush, shutdown, getSessionId } from './core.js';
export type { TrackerConfig, ResolvedConfig, TelemetryEvent, BatchPayload } from './types.js';
export { EventType } from './types.js';

import { init, flush, shutdown, getSessionId } from './core.js';

const EchoDom = { init, flush, shutdown, getSessionId } as const;
export default EchoDom;
