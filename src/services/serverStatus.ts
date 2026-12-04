/**
 * Which providers the server has keys for. Loaded once; getters return the cached value
 * (false until the first response arrives).
 */

export interface ServerStatus {
  ai: { gemini: boolean; groq: boolean };
  search: { tavily: boolean; serper: boolean; serpApi: boolean };
  email: boolean;
  storage: boolean;
  graph: boolean;
  payments: boolean;
  /** Nova can listen and speak (Sarvam AI key set). */
  voice?: boolean;
}

let cached: ServerStatus | null = null;

export const serverStatusReady: Promise<ServerStatus | null> = fetch('/api/status', {
  signal: AbortSignal.timeout(5000)
})
  .then(r => (r.ok ? r.json() : null))
  .then(json => {
    cached = json;
    return json;
  })
  .catch(() => null);

export function getServerStatus(): ServerStatus | null {
  return cached;
}
