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

  constructor(statusCode: number, messages: string[]) {
    super(messages.join(' '));
    this.name = 'ApiRequestError';
    this.statusCode = statusCode;
    this.messages = messages;
  }
}

export const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ??
  'http://localhost:3000';

export interface HealthResponse {
  status: 'ok';
  database: 'up';
  timestamp: string;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let messages = [`Napaka strežnika (${response.status}).`];
    try {
      const errBody = (await response.json()) as Partial<ApiErrorBody>;
      if (Array.isArray(errBody.message) && errBody.message.length > 0) {
        messages = errBody.message;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new ApiRequestError(response.status, messages);
  }

  return (await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>('/health');
}
