import { getAccessToken, UNAUTHORIZED_EVENT } from '../auth/storage';

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string[];
  path: string;
  timestamp: string;
}

export class ApiRequestError extends Error {
  readonly statusCode: number;
  readonly messages: string[];
  readonly retryAfterSeconds: number | null;

  constructor(statusCode: number, messages: string[], retryAfterSeconds: number | null = null) {
    super(messages.join(' '));
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.messages = messages;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function normalizeApiBaseUrl(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

/** Built-in fallback; in production the API base is resolved at load time (see resolveApiBase.ts). */
export const DEFAULT_API_BASE_URL =
  normalizeApiBaseUrl(import.meta.env.VITE_API_URL) ?? 'http://localhost:3000';

/**
 * Active API base URL. Exported as a live `let` binding so every module that imports it
 * (schemas, URL builders, links) sees the value chosen at load time before React renders.
 */
export let API_BASE_URL = DEFAULT_API_BASE_URL;

let resolvedApiBaseUrls: string[] = [DEFAULT_API_BASE_URL];

export function setResolvedApiBaseUrl(selected: string, candidates: readonly string[]): void {
  const normalizedSelected = normalizeApiBaseUrl(selected) ?? DEFAULT_API_BASE_URL;
  API_BASE_URL = normalizedSelected;
  const normalizedCandidates = candidates
    .map((candidate) => normalizeApiBaseUrl(candidate))
    .filter((candidate): candidate is string => candidate !== null);
  resolvedApiBaseUrls = normalizedCandidates.includes(normalizedSelected)
    ? normalizedCandidates
    : [normalizedSelected, ...normalizedCandidates];
}

/** All candidate API base URLs discovered at load time (used to block links pointing at our own hosts). */
export function getApiBaseUrlCandidates(): string[] {
  return [...resolvedApiBaseUrls];
}

interface RequestResult<T> {
  data: T;
  response: Response;
}

const AUTH_FREE_PATHS = ['/auth/login', '/auth/register'];

async function request<T>(path: string, init: RequestInit = {}): Promise<RequestResult<T>> {
  const headers = new Headers(init.headers);
  const token = getAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiRequestError(0, [
      'Strežnika ni bilo mogoče doseči. Preverite povezavo in poskusite znova.',
    ]);
  }

  if (!response.ok) {
    let messages = [`Napaka strežnika (${response.status}).`];
    try {
      const errorBody = (await response.json()) as Partial<ApiErrorBody>;
      if (Array.isArray(errorBody.message) && errorBody.message.length > 0) {
        messages = errorBody.message.map((item) => String(item));
      }
    } catch {
      // Non-JSON error body: keep the generic message.
    }

    const retryAfterHeader = response.headers.get('Retry-After');
    const retryAfterSeconds =
      retryAfterHeader !== null && Number.isFinite(Number(retryAfterHeader))
        ? Number(retryAfterHeader)
        : null;

    if (response.status === 401 && !AUTH_FREE_PATHS.includes(path)) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    throw new ApiRequestError(response.status, messages, retryAfterSeconds);
  }

  if (response.status === 204) {
    return { data: undefined as T, response };
  }

  const text = await response.text();
  if (text.length === 0) {
    return { data: undefined as T, response };
  }

  return { data: JSON.parse(text) as T, response };
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const result = await request<T>(path, init);
  return result.data;
}

export async function apiFetchList<T>(path: string, init?: RequestInit): Promise<{ items: T[]; total: number }> {
  const result = await request<T[]>(path, init);
  const totalHeader = result.response.headers.get('X-Total-Count');
  const total =
    totalHeader !== null && Number.isFinite(Number(totalHeader))
      ? Number(totalHeader)
      : result.data.length;
  return { items: result.data, total };
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return apiFetch<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
}

export function apiDelete(path: string): Promise<void> {
  return apiFetch<void>(path, { method: 'DELETE' });
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    return error.messages.join(' ');
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Prišlo je do neznane napake.';
}

export function buildShortUrl(code: string): string {
  return `${API_BASE_URL}/r/${encodeURIComponent(code)}`;
}
