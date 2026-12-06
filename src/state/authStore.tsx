import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { configureApiAuth, ApiError } from '../api/client';
import {
  fetchProfile,
  fetchUiSettings,
  loginWithPassword,
} from '../api/endpoints/auth';

const TOKEN_STORAGE_KEY = 'recordvault.auth.token';
const SESSION_EXPIRED_KEY = 'recordvault.auth.expired';

export interface AuthUser {
  id: number | null;
  username: string;
  displayName: string;
  isSuperuser: boolean;
  permissions: string[];
}

interface AuthContextValue {
  token: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  user: AuthUser | null;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (
    username: string,
    password: string,
    rememberDevice: boolean,
  ) => Promise<void>;
  logout: (notice?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readPersistedToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ??
    window.localStorage.getItem(TOKEN_STORAGE_KEY)
  );
}

function writePersistedToken(token: string, rememberDevice: boolean): void {
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  if (rememberDevice) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

function clearPersistedToken(): void {
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(readPersistedToken);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() =>
    Boolean(readPersistedToken()),
  );
  const [sessionNotice, setSessionNotice] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const flag = window.sessionStorage.getItem(SESSION_EXPIRED_KEY);
    if (flag) {
      window.sessionStorage.removeItem(SESSION_EXPIRED_KEY);
      return flag;
    }
    return null;
  });

  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const logout = useCallback(
    (notice?: string) => {
      clearPersistedToken();
      tokenRef.current = null;
      setToken(null);
      setUser(null);
      setIsBootstrapping(false);
      queryClient.clear();
      if (notice) {
        setSessionNotice(notice);
      }
    },
    [queryClient],
  );

  useEffect(() => {
    configureApiAuth(
      () => tokenRef.current,
      () => {
        logout('Your session expired or was revoked. Please sign in again.');
      },
    );
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setIsBootstrapping(false);
      return;
    }

    const controller = new AbortController();
    setIsBootstrapping(true);

    Promise.allSettled([
      fetchUiSettings(controller.signal),
      fetchProfile(controller.signal),
    ])
      .then(([uiRes, profileRes]) => {
        if (controller.signal.aborted) return;

        if (
          uiRes.status === 'rejected' &&
          uiRes.reason instanceof ApiError &&
          uiRes.reason.status === 401
        ) {
          return;
        }

        const ui = uiRes.status === 'fulfilled' ? uiRes.value : null;
        const profile =
          profileRes.status === 'fulfilled' ? profileRes.value : null;

        const firstName =
          profile?.first_name || ui?.user?.first_name || '';
        const lastName =
          profile?.last_name || ui?.user?.last_name || '';
        const fullName = `${firstName} ${lastName}`.trim();
        const username =
          ui?.user?.username || ui?.display_name || profile?.email || 'Member';

        setUser({
          id: ui?.user?.id ?? null,
          username,
          displayName: fullName || ui?.display_name || username,
          isSuperuser: Boolean(ui?.user?.is_superuser),
          permissions: Array.isArray(ui?.permissions) ? ui.permissions : [],
        });
        setIsBootstrapping(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIsBootstrapping(false);
        }
      });

    return () => controller.abort();
  }, [token]);

  const login = useCallback(
    async (username: string, password: string, rememberDevice: boolean) => {
      const response = await loginWithPassword(username, password);
      writePersistedToken(response.token, rememberDevice);
      tokenRef.current = response.token;
      setSessionNotice(null);
      setToken(response.token);
    },
    [],
  );

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      isBootstrapping,
      user,
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
    }),
    [
      token,
      isBootstrapping,
      user,
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
