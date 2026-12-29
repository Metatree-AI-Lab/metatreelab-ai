// Only the access token is kept, for every tab of this browser, until the server's own end date. The refresh token is never stored.
const KEY = 'metatree-portal';
export type Session = { token: string; expiresAt: number };

function stored(from: () => Storage): Session | undefined {
  try {
    const saved = JSON.parse(from().getItem(KEY) ?? 'null');
    if (typeof saved?.token === 'string' && typeof saved.expiresAt === 'number') return saved;
  } catch { /* Unreadable counts as signed out. */ }
}
const drop = (from: () => Storage) => { try { from().removeItem(KEY); } catch { /* Nothing was kept. */ } };
const browser = () => localStorage;
const tab = () => sessionStorage;

export function readSession(): Session | 'expired' | null {
  const shared = stored(browser);
  // Sessions used to be kept per tab. One that is still good moves over, unless the browser has a newer one.
  const own = stored(tab);
  const good = [shared, own].find(session => session && session.expiresAt > Date.now());
  if (good) return own ? saveSession(good) : good;
  clearSession();
  return shared || own ? 'expired' : null;
}
export function saveSession(session: Session): Session {
  const text = JSON.stringify(session);
  try {
    localStorage.setItem(KEY, text);
    drop(tab);
  } catch {
    // Without shared storage it still works in this tab.
    sessionStorage.setItem(KEY, text);
  }
  return session;
}
export function clearSession() {
  drop(browser);
  drop(tab);
}

/** Signs out in this browser at once, then tells the server that the token must stop working, even if the page is closed.
 * Without a connection the browser is signed out all the same. */
export function signOut(base: string, { token }: Session) {
  clearSession();
  return fetch(base + '/business/auth/logout', {
    method: 'POST', keepalive: true, cache: 'no-store', credentials: 'omit', headers: { Authorization: 'Bearer ' + token },
  }).then(() => {}, () => {});
}

/** Calls back when another tab may have signed in or out. A page brought back by the Back button missed what happened meanwhile. */
export function watchSession(changed: () => void) {
  const written = (event: StorageEvent) => { if (event.key === KEY || event.key === null) changed(); };
  addEventListener('storage', written);
  addEventListener('pageshow', changed);
  addEventListener('focus', changed);
  document.addEventListener('visibilitychange', changed);
  return () => {
    removeEventListener('storage', written);
    removeEventListener('pageshow', changed);
    removeEventListener('focus', changed);
    document.removeEventListener('visibilitychange', changed);
  };
}

const ACCOUNT = 'metatree-portal-account';
/** Who a token belongs to: an id, no name or address. */
export function accountOf(token: string): string | undefined {
  try {
    const { sub } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof sub === 'string' ? sub : undefined;
  } catch { return undefined; }
}
/** Notes whose account this tab shows, and tells whether it showed another one before. */
export function changedAccount(token: string): boolean {
  const account = accountOf(token);
  if (!account) return false;
  try {
    const last = sessionStorage.getItem(ACCOUNT);
    sessionStorage.setItem(ACCOUNT, account);
    return last !== null && last !== account;
  } catch { return false; }
}
