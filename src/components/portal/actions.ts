import type { Locale } from '../../config/site';
import { LEGAL_VERSION } from '../../data/legal-version.mjs';
import { origin } from './account.ts';
import { ApiError, type Request } from './api.ts';
import type { AiBought, AiSeatActions } from './ai';
import type { ProxyPayActions } from './proxy-pay';
import type { MacActions, StaffActions, Tools } from './types';

// Refused for certain. After a timeout or an unclear error, the same request ID is sent again.
const refused = (error: unknown) => error instanceof ApiError && [400, 402, 409, 503].includes(error.status) && error.code !== 'AI_ORDER_RUNNING';

/** Sends a request under an ID that lasts until its outcome is known. */
async function once<R>(ids: Record<string, string>, key: string, send: (requestId: string) => Promise<R>): Promise<R> {
  const requestId = ids[key] ??= crypto.randomUUID();
  try {
    const result = await send(requestId);
    delete ids[key];
    return result;
  } catch (error) {
    if (refused(error)) delete ids[key];
    throw error;
  }
}

/** The version shown on this page, which is what the customer agrees to. */
export const legalVersions = { termsVersion: LEGAL_VERSION, privacyVersion: LEGAL_VERSION };

/**
 * Some purchases need the current terms accepted first. `ask` shows them; after a yes the same request is sent again.
 * After a no, the server's refusal stands.
 */
export async function withConsent<R>(request: Request, ask: () => Promise<boolean>, send: () => Promise<R>): Promise<R> {
  try {
    return await send();
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'LEGAL_NOT_ACCEPTED' || !await ask()) throw error;
    await request('/business/consents', 'POST', legalVersions);
    return send();
  }
}

/** What the Mac cards can do, sent to the server. */
export function macActions({ request, requestIds, consented }: Pick<Tools, 'request' | 'requestIds' | 'consented'>): MacActions {
  const macs = '/business/cloud-macs';
  return {
    acceptTerms: version => request(macs + '/terms', 'POST', { version }),
    buy: (model, hours) => once(requestIds, `hours:${model}:${hours}`, requestId => consented(() => request(macs + '/hours', 'POST', { model, hours, requestId }))),
    swap: (from, to) => once(requestIds, `swap:${from}:${to}`, requestId => request(macs + '/hours/swap', 'POST', { from, to, requestId })),
    start: (model, at) => once(requestIds, `start:${model}:${at?.toISOString() ?? ''}`, requestId =>
      at ? request(macs + '/bookings', 'POST', { model, scheduledAt: at.toISOString() }) : request(macs, 'POST', { model, requestId })),
    cancelBooking: id => request(`${macs}/bookings/${id}`, 'DELETE'),
    pause: id => request(`${macs}/${id}/pause`, 'POST'),
    resume: id => request(`${macs}/${id}/resume`, 'POST'),
    stop: id => request(`${macs}/${id}/stop`, 'POST'),
    keep: (id, keepMachine) => request(`${macs}/${id}/keep`, 'PUT', { keepMachine }),
  };
}

export function aiSeatActions({ request, requestIds, consented }: Pick<Tools, 'request' | 'requestIds' | 'consented'>): AiSeatActions {
  const seats = '/business/ai/seats';
  return {
    buy: (plan, term, quantity, unitCents) => once(requestIds, `ai:${plan}:${term}:${quantity}:${unitCents}`, requestId =>
      consented(() => request<AiBought>(seats, 'POST', { plan, term, quantity, unitCents, requestId }))),
    upgrade: (seat, plan, cents) => once(requestIds, `ai-up:${seat}:${plan}:${cents}`, requestId =>
      consented(() => request(`${seats}/${seat}/upgrade`, 'POST', { plan, cents, requestId }))),
    assign: (seat, userId) => request(`${seats}/${seat}/user`, 'PUT', { userId }),
    autoRenew: (seat, autoRenew) => request(`${seats}/${seat}/auto-renew`, 'PUT', { autoRenew }),
    limit: (userId, credits) => request(`/business/ai/limits/${userId}`, 'PUT', { credits }),
  };
}

export function proxyPayActions({ request, requestIds, consented }: Pick<Tools, 'request' | 'requestIds' | 'consented'>): ProxyPayActions {
  const path = '/business/proxy-pay';
  return {
    buy: (order, cents) => once(requestIds, 'proxy:' + JSON.stringify([order, cents]), requestId =>
      consented(() => request(path, 'POST', { ...order, cents, confirmed: true, requestId }))),
    autoRenew: (id, autoRenew) => request(`${path}/${id}/auto-renew`, 'PUT', { autoRenew }),
    cancel: id => request(`${path}/${id}/cancel`, 'POST'),
    answer: (id, change) => request(`${path}/${id}/answer`, 'POST', change),
    resume: (id, usd, cents) => consented(() => request(`${path}/${id}/resume`, 'POST', { usd, cents })),
  };
}

export function staffActions({ request }: Tools, lang: Locale): StaffActions {
  return {
    create: person => request('/business/users', 'POST', { ...person, ...origin(lang) }),
    invite: (plan, email) => request(`/business/${plan}/invitations`, 'POST', { email }),
    revoke: (plan, id) => request(`/business/${plan}/seats/${id}`, 'DELETE'),
    allowMac: (id, allowed) => request(`/business/cloud-macs/members/${id}`, 'PUT', { allowed }),
    disable: id => request(`/business/users/${id}`, 'PUT', { status: 'inactive' }),
  };
}
