/**
 * Thin client for the Genesis server API. Attaches the signed session token to every call.
 */

const TOKEN_KEY = 'genesis_session_token';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function getSessionToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export const SESSION_EXPIRED_EVENT = 'genesis:session-expired';

export async function apiFetch<T = any>(
  path: string,
  options: { method?: string; body?: unknown; timeoutMs?: number; keepalive?: boolean } = {}
): Promise<T> {
  const token = getSessionToken();
  const res = await fetch(path, {
    method: options.method || (options.body !== undefined ? 'POST' : 'GET'),
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(options.timeoutMs ?? 15000),
    keepalive: options.keepalive
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    // A stored session the server no longer accepts (expired or revoked): let the app sign out cleanly.
    if (res.status === 401 && token && !path.startsWith('/api/auth/')) {
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
    }
    throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

/** True when the server answered that cloud storage isn't configured, or couldn't be reached at all. */
export function isStorageUnavailable(err: unknown): boolean {
  return !(err instanceof ApiError) || err.status === 503 || err.status === 404;
}
