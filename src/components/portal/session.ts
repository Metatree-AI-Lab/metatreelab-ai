// Only the access token is kept, and only for this tab. The refresh token is never stored.
const KEY = 'metatree-portal';
export type Session = { token: string; expiresAt: number };

export function readSession(): Session | 'expired' | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (typeof saved?.token !== 'string' || typeof saved.expiresAt !== 'number') return null;
    if (saved.expiresAt > Date.now()) return saved;
    clearSession();
    return 'expired';
  } catch {
    return null;
  }
}
export function saveSession(session: Session): Session {
  sessionStorage.setItem(KEY, JSON.stringify(session));
  return session;
}
export function clearSession() {
  sessionStorage.removeItem(KEY);
}
