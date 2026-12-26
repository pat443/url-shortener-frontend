import type { AuthUser, UserRole } from '../api/types';

export interface StoredAuth {
  accessToken: string;
  user: AuthUser;
}

const STORAGE_KEY = 'krajšalnik-povezav-auth';

function isUserRole(value: unknown): value is UserRole {
  return value === 'USER' || value === 'ADMIN';
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as { id?: unknown; email?: unknown; role?: unknown };
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.email === 'string' &&
    isUserRole(candidate.role)
  );
}

export function loadStoredAuth(): StoredAuth | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { accessToken?: unknown; user?: unknown };
    if (typeof parsed.accessToken !== 'string' || !isAuthUser(parsed.user)) {
      return null;
    }
    return { accessToken: parsed.accessToken, user: parsed.user };
  } catch {
    return null;
  }
}

export function saveStoredAuth(auth: StoredAuth): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
}

export function clearStoredAuth(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

export function getAccessToken(): string | null {
  return loadStoredAuth()?.accessToken ?? null;
}

export const UNAUTHORIZED_EVENT = 'krajšalnik:unauthorized';
