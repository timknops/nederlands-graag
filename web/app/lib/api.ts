function getApiBase(): string {
  // Browser: dezelfde host als frontend, backend op :8000
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:8000/api/v1`;
  }
  // Fallback voor server/SSR zodat het niet crasht
  return 'http://localhost:8000/api/v1';
}
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Read a cookie value by name from document.cookie.
 */
function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[2]) : null;
}

/**
 * Ensures we have a CSRF token available for Django.
 *
 * - First, try to read "csrftoken" from cookies (fast).
 * - If not available, call GET /auth/csrf to let Django set the CSRF cookie
 *   and return the token in JSON.
 */
async function ensureCsrfToken(): Promise<string> {
  const tokenFromCookie = getCookie('csrftoken');
  if (tokenFromCookie) return tokenFromCookie;

  const res = await fetch(`${getApiBase()}/auth/csrf`, {
    method: 'GET',
    credentials: 'include', // IMPORTANT: include cookies (session + csrf cookie)
  });

  if (!res.ok) throw new ApiError(res.status, 'Failed to fetch CSRF token');
  const data = (await res.json()) as { csrfToken: string };
  return data.csrfToken;
}

function needsCsrf(method?: string) {
  const m = (method || 'GET').toUpperCase();
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(m);
}

/**
 * Generic helper to call the API.
 *
 * - Adds JSON Content-Type automatically if you provide a body.
 * - Adds X-CSRFToken header for mutating requests.
 * - Always sends credentials (cookies) so Django sessions work.
 * - Parses JSON response.
 * - If response is not ok, throws ApiError with a useful message.
 */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!headers['Content-Type'] && options.body) {
    headers['Content-Type'] = 'application/json';
  }

  if (needsCsrf(method)) {
    const token = await ensureCsrfToken();
    headers['X-CSRFToken'] = token;
  }

  const res = await fetch(`${getApiBase()}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  // Try to parse JSON. If response has no JSON body, fallback to {}
  const data: unknown = await res.json().catch(() => ({}) as unknown);

  // Small helper to check if something is an object
  const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

  if (!res.ok) {
    const detail = isRecord(data) ? data['detail'] : undefined;
    const msg = typeof detail === 'string' ? detail : JSON.stringify(detail ?? data);

    throw new ApiError(res.status, msg);
  }

  // If ok, return typed data
  return data as T;
}
