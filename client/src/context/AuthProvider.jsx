import { useCallback, useEffect, useMemo, useState } from 'react';
import { getMe, loginOwner, registerOwner } from '../api/auth.js';
import { clearToken, readToken, saveToken } from '../lib/tokenStorage.js';
import { AuthContext } from './authContext.js';

const LOGGED_OUT = { status: 'anonymous', token: null, staff: null, restaurant: null, error: '' };

function initialSession() {
  const token = readToken();
  return token ? { ...LOGGED_OUT, status: 'loading', token } : LOGGED_OUT;
}

// Owner session for the whole app. status: 'loading' (checking a saved token), 'authenticated',
// 'anonymous', or 'error' (server unreachable; the token is kept so "Try again" can work).
export default function AuthProvider({ children }) {
  const [session, setSession] = useState(initialSession);
  const { status, token } = session;

  // A saved token is checked with the server on start, and again after "Try again".
  useEffect(() => {
    if (status !== 'loading') return undefined;
    const controller = new AbortController();
    // A login or logout that happens meanwhile aborts this check; its late answer must not
    // overwrite the newer session.
    getMe(token, { signal: controller.signal })
      .then(({ staff, restaurant }) => {
        if (controller.signal.aborted) return;
        setSession({ ...LOGGED_OUT, status: 'authenticated', token, staff, restaurant });
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        if (err.status === 401) {
          clearToken();
          setSession(LOGGED_OUT);
          return;
        }
        setSession((current) => ({ ...current, status: 'error', error: err.message }));
      });
    return () => controller.abort();
  }, [status, token]);

  const startSession = useCallback(({ token: newToken, staff, restaurant }) => {
    saveToken(newToken);
    setSession({ ...LOGGED_OUT, status: 'authenticated', token: newToken, staff, restaurant });
  }, []);

  const login = useCallback(
    async (credentials) => startSession(await loginOwner(credentials)),
    [startSession],
  );
  const register = useCallback(
    async (details) => startSession(await registerOwner(details)),
    [startSession],
  );
  const logout = useCallback(() => {
    clearToken();
    setSession(LOGGED_OUT);
  }, []);
  const retry = useCallback(
    () => setSession((current) => ({ ...current, status: 'loading', error: '' })),
    [],
  );

  // The plan ended while the owner was using the app (the server answered PLAN_ENDED): load the
  // café again, so RequireAuth sees the ended plan and opens the Plan page.
  const reloadCafe = useCallback(() => {
    getMe(token)
      .then(({ staff, restaurant }) => setSession((current) => ({ ...current, staff, restaurant })))
      .catch(() => {});
  }, [token]);

  // Calls an owner API function with the current token: withAuth(getMenu) calls getMenu(token).
  // A 401 means the token expired or was revoked, so the owner is sent back to the login page.
  const withAuth = useCallback(
    async (apiFn, ...args) => {
      try {
        return await apiFn(token, ...args);
      } catch (err) {
        if (err.status === 401) logout();
        if (err.code === 'PLAN_ENDED') reloadCafe();
        throw err;
      }
    },
    [token, logout, reloadCafe],
  );

  // Keeps the header and other pages in step after the owner edits the café settings.
  const setRestaurant = useCallback(
    (restaurant) => setSession((current) => ({ ...current, restaurant })),
    [],
  );

  // startSession is also used after a password change, which answers with a new token.
  const value = useMemo(
    () => ({ ...session, login, register, logout, retry, withAuth, setRestaurant, startSession }),
    [session, login, register, logout, retry, withAuth, setRestaurant, startSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
