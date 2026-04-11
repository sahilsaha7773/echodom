/**
 * Schedule work during an idle period. Falls back to setTimeout
 * in browsers that don't support requestIdleCallback.
 */
export function scheduleIdle(callback: () => void): void {
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(() => callback());
  } else {
    setTimeout(callback, 0);
  }
}
