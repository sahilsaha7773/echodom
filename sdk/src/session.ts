const SESSION_KEY = '__echodom_sid';

export function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
  } catch {
    // sessionStorage unavailable (e.g. sandboxed iframe) — fall through
  }

  const id = generateId();

  try {
    sessionStorage.setItem(SESSION_KEY, id);
  } catch {
    // write failed — session id will be ephemeral but still usable
  }

  return id;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older browsers
  return 'xxxx-xxxx-4xxx-yxxx-xxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
