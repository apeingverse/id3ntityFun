// app/lib/auth.ts
export const TOKEN_KEY = 'id3ntity:token';
const EVENT = 'id3ntity-auth-changed';

export function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (e) {
    console.warn('[auth] failed to set token:', e);
  }
  emitAuthChange(true);
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (e) {
    console.warn('[auth] failed to clear token:', e);
  }
  emitAuthChange(false);
}

export function emitAuthChange(authed: boolean) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { authed } }));
  }
}

export function onAuthChange(handler: (authed: boolean) => void) {
  const listener = (e: Event) => {
    const ce = e as CustomEvent<{ authed: boolean }>;
    handler(!!ce.detail?.authed);
  };
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** Convenience */
export function authHeader(): HeadersInit {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}
