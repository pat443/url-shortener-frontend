import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiPost } from '../api/client';
import type { AuthResponse, AuthUser } from '../api/types';
import type { CredentialsFormValues } from '../schemas/auth';
import { clearStoredAuth, loadStoredAuth, saveStoredAuth, UNAUTHORIZED_EVENT } from './storage';

interface AuthContextValue {
  user: AuthUser | null;
  login: (values: CredentialsFormValues) => Promise<AuthUser>;
  register: (values: CredentialsFormValues) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredAuth()?.user ?? null);
  const queryClient = useQueryClient();

  const logout = useCallback((): void => {
    clearStoredAuth();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const authenticate = useCallback(
    async (path: '/auth/login' | '/auth/register', values: CredentialsFormValues): Promise<AuthUser> => {
      const response = await apiPost<AuthResponse>(path, {
        email: values.email.trim(),
        password: values.password,
      });
      saveStoredAuth({ accessToken: response.accessToken, user: response.user });
      queryClient.clear();
      setUser(response.user);
      return response.user;
    },
    [queryClient],
  );

  const login = useCallback(
    (values: CredentialsFormValues): Promise<AuthUser> => authenticate('/auth/login', values),
    [authenticate],
  );

  const register = useCallback(
    (values: CredentialsFormValues): Promise<AuthUser> => authenticate('/auth/register', values),
    [authenticate],
  );

  useEffect(() => {
    const handleUnauthorized = (): void => {
      logout();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, login, register, logout }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth mora biti uporabljen znotraj AuthProvider.');
  }
  return context;
}
