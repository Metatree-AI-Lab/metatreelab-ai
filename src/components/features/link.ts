/** What is wrong with a pasted link, or the name it would get. The same conditions as in the desktop app. Nothing is sent anywhere. */
export type LinkProblem = 'empty' | 'subscription' | 'kind' | 'incomplete' | 'transport' | 'reality';
export type LinkAnswer = { ok: true; name: string } | { ok: false; problem: LinkProblem };
const no = (problem: LinkProblem): LinkAnswer => ({ ok: false, problem });

export function checkLink(text: string): LinkAnswer {
  const value = text.trim();
  if (!value) return no('empty');
  if (/^https?:\/\//i.test(value)) return no('subscription');
  if (!/^vless:\/\//i.test(value)) return no('kind');
  let url: URL;
  // A browser only takes user names and ports apart for addresses it knows.
  try { url = new URL(value.replace(/^vless:/i, 'https:')); } catch { return no('incomplete'); }
  const query = url.searchParams;
  if (!/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(url.username) || !url.hostname) return no('incomplete');
  if ((query.get('type') ?? 'tcp') !== 'tcp') return no('transport');
  if (query.get('security') !== 'reality' || !query.get('pbk') || !query.get('sni')) return no('reality');
  let name = '';
  try { name = decodeURIComponent(url.hash.slice(1)); } catch { /* A broken name does not stop the connection. */ }
  return { ok: true, name: name || url.hostname };
}
