/** Personal and Light have one seat assigned to the buyer. Light has one country. */
export type PlanId = 'basic-vpn' | 'light-vpn' | 'team-vpn' | 'dedicated-vpn';

export type Seat = { id: string; email?: string; name?: string; status: 'assigned' | 'invited' | 'inactive' };
export type AdminPlan = {
  admin: true;
  company: string;
  accountType?: 'company' | 'personal';
  /** The administrator's own seat, and the address it is asked for with. */
  seat?: 'none' | 'invited' | 'assigned';
  email?: string;
  plan: { seats: number; unitCents: number; bytes?: number };
  /** Where it can be opened now. Empty while it cannot be bought here. */
  regions?: string[];
  region?: string | null;
  /** Light plan: the country from the next renewal on, when that is another one. */
  nextRegion?: string;
  /** On basic-vpn while the light plan runs: the price now, and what the unused days of light took off. */
  upgrade?: { cents: number; creditCents: number };
  suspended: boolean;
  active: boolean;
  validUntil?: string;
  autoRenew: boolean;
  /** The previous period ended and automatic renewal is due. */
  renewalPending?: boolean;
  /** Dedicated plan only. While deploying, the price is held and not yet charged. */
  gateway?: {
    state: 'none' | 'deploying' | 'active' | 'suspended' | 'failed';
    region: string | null;
    ipv4: string | null;
    startedAt: string | null;
    failure: string | null;
    /** Bytes in this UTC month. */
    traffic: { inbound: number; outbound: number; limit: number; capped: boolean; measuredAt: string } | null;
  };
  seats: Seat[];
};
export type MemberPlan = { admin: false; company: string; accountType?: 'company' | 'personal'; seat: 'assigned' | 'invited' | 'none' };

export type Entry = {
  id: string;
  /** adjustment: corrected by us by hand, either way. Neither spending nor a top-up. */
  kind: 'topup' | 'charge' | 'reversal' | 'adjustment';
  item: 'top-up' | 'adjustment' | PlanId | 'cloud-mac-hours' | 'cloud-mac-traffic' | 'ai-membership' | 'proxy-subscription';
  /** AUD cents. Money in is positive, money out is negative. */
  amountCents: number;
  balanceAfterCents: number;
  quantity?: number;
  mac?: string;
  region?: string;
  periodStart?: string;
  periodEnd?: string;
  /** Only for a top-up: what a coupon added, and what was paid when that was not AUD. */
  discountCents?: number;
  paidIn?: { currency: PayCurrency; cents: number };
  at: string;
};
export type PayCurrency = 'AUD' | 'USD' | 'CNY';
/** One currency to pay in. A$1 is `rate` of it. */
export type Offer = { currency: PayCurrency; rate: number; providers: Provider[]; methods: string[] };
export type Provider = 'stripe' | 'airwallex';
export type BalancePage = {
  /** Free to spend; held money is not part of it. */
  balanceCents: number;
  heldCents?: number;
  more: boolean;
  entries: Entry[];
  /** Without `providers`, only Stripe. Without `currencies`, only AUD and no coupons. */
  topUp: { min: number; max: number; providers?: Provider[]; currencies?: Offer[] } | null;
};

export type BillingProfile = { name: string; country?: string; abn?: string; address?: string; email?: string };
export type BillingDocument = {
  id: string;
  kind: 'receipt' | 'tax-invoice' | 'credit-note' | 'statement';
  number: string;
  issuedAt: string;
  /** What was paid, returned, or used in the month. */
  amountCents: number;
  gstCents: number | null;
  /** The document that a credit note corrects. */
  original: string | null;
  /** Only for a statement, such as 2026-12. */
  month: string | null;
};
export type PaymentRequest = {
  id: string;
  number: string;
  currency: string;
  amountCents: number;
  transfer: 'domestic' | 'overseas';
  validUntil: string;
  /** AUD that has arrived so far, whatever currency was asked for. */
  receivedCents: number;
  status: 'open' | 'part-paid' | 'paid' | 'expired';
  /** Where to pay to, while it is still open. */
  bank: { accountName: string; bsb: string; accountNumber: string; swift?: string; bankName?: string; bankAddress?: string } | null;
};
/** Invoices and bank transfers. The first page of documents, newest first. */
export type Billing = { more: boolean; documents: BillingDocument[]; profile: BillingProfile; requests: PaymentRequest[]; bankTransfer: boolean };

type Machine = { model: string; region: string; name: string };
export type MacRun = Machine & {
  id: string;
  /** scheduled is a booking whose machine has not been rented yet. */
  state: 'scheduled' | 'starting' | 'running' | 'pausing' | 'paused' | 'resuming' | 'stopping' | 'stopped' | 'aborting' | 'failed';
  /** Taken from the hours for this run so far, up to paidUntil. */
  chargedMinutes: number;
  startedAt?: string;
  paidUntil?: string;
  /** The clock ends here; the machine is released a little later, at stoppedAt. */
  endedAt?: string;
  stoppedAt?: string;
  /** user, hours, held, fault, staff or suspended; more may be added. */
  stopReason?: string;
  /** Only when the hours run out within 6 hours. */
  endsAt?: string;
  /** Minutes of the parts before the current one, which began at resumedAt. */
  usedMinutes?: number;
  resumedAt?: string;
  /** While paused: taken already and not used yet. */
  reservedMinutes?: number;
  pauseReason?: 'user' | 'hours' | 'noshow' | 'traffic';
  heldUntil?: string | null;
  /** The machine is rented for 24 hours at a time; this is when the current 24 hours end. */
  windowEndsAt?: string | null;
  /** Kept past the 24 hours, against a minimum of hours per day. */
  keepMachine?: boolean;
  scheduledAt?: string | null;
  /** The machine is rented from here on; cancelling later costs the minimum hours. */
  freeCancelUntil?: string | null;
  /** The hours ran out: buy more before this, or the Mac is shut down. */
  graceUntil?: string | null;
  /** Joined from /:id/status; null while that is not available. */
  status?: MacStatus | null;
};
export type MacStatus = {
  step: 'queued' | 'booting' | 'preparing' | 'ready' | 'stopping' | 'stopped';
  /** Whether a start that is not finished can be cancelled without losing hours. */
  freeCancel?: boolean;
  heldUntil: string | null;
  autoStopAt: string | null;
  /** If it is shut down now. */
  afterStop: { dataKeptDays: number; startAgainAt: string };
  /** After a shutdown, while the machine is still being cleaned. */
  startAgainAt: string | null;
};
/** Who may use Macs, and the caller's own terms and keys. */
export type MacAccess = {
  terms: { version: string; accepted: boolean };
  keys: { id: string; name: string; fingerprint: string }[];
  /** Administrators only. */
  allowedUserIds?: string[];
};
export type Booking = { id: string; model: string; scheduledAt: string; state: string; failure: string | null };
/** gatewayUrl answers any browser, so a failure there is the customer's own network. */
export type MacCheck = { machine: 'ready' | 'starting' | 'paused' | 'stopped' | 'unreachable'; gateway: 'ok' | 'unreachable'; gatewayUrl: string };
export type MacConnection = { ssh: string };
/** The tunnel command works once, within minutes. */
export type MacSharing = { tunnel: string; address: string; username: string; password: string; expiresAt: string };
export type MacModel = {
  id: string; region: string; name: string; hourCents: number; dayCents: number;
  /** From this many hours in one purchase, the customer pays this percentage. Ascending. */
  discounts: { hours: number; percent: number }[];
};
/** Data sent out of all the company's Macs, in bytes. */
export type MacTraffic = {
  /** All that came with the hours bought so far. */
  includedBytes: number;
  usedBytes: number;
  /** Left of what came with the hours. */
  remainingBytes: number;
  /** Left of the whole GB already bought from the balance. */
  paidLeftBytes?: number;
  /** Missing for employees. */
  centsPerGb?: { AUD: number };
  measuredAt?: string | null;
};
export type Macs = {
  available: boolean;
  /** Without holdHours pausing is not offered, and without scheduling no start in advance. */
  rules: { minHours: number; minStartHours: number; keepDiskDays: number; holdHours?: number; graceMinutes?: number; scheduling?: boolean };
  models: MacModel[];
  /** swapTo: models these hours may move to for free, sent only while the server allows it. */
  hours: (Machine & { minutesLeft: number; swapTo?: string[] })[];
  /** Shown only when the server sends it. */
  traffic?: MacTraffic | null;
  disks: (Machine & { id: string; keepUntil: string })[];
  runs: MacRun[];
  bookings?: Booking[];
  /** Joined from /access; null while that is not available. */
  access: MacAccess | null;
};
/** From the existing business account API. */
export type Person = { id: string; email: string; name: string; role: 'admin' | 'member'; status: 'active' | 'inactive' };

/** /business/auth/me, which still answers after the account or the company was switched off. */
export type Me = { name?: string; email?: string; role: string; status: string; business: { name: string; status: string } | null };

export class ApiError extends Error {
  status: number;
  /** The server's reason, such as SEATS_IN_USE. Never shown as it is. */
  code: string;
  /** availableAt with MAC_CLEANING, usedBy with DESKTOP_IN_USE, minCents and maxCents with a coupon that needs another amount, role when a suspended company signs in. */
  detail: { availableAt?: string | null; usedBy?: string | null; role?: string; code?: string; minCents?: number; maxCents?: number };
  constructor(status: number, code = '', detail: ApiError['detail'] = {}) {
    super(`Request failed: ${status} ${code}`);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

/** The server has this feature, but it is not switched on yet. */
export const notOpen = (error: unknown) => error instanceof ApiError && error.detail.code === 'NOT_OPEN';

/** Sends a request whose answer arrives in parts. Resolves once it is complete. */
export type Stream = (path: string, body: object, onPart: (part: unknown) => void, signal: AbortSignal) => Promise<void>;

export function streamer(base: string, token: string): Stream {
  return async (path, body, onPart, signal) => {
    let ended = false;
    try {
      const response = await fetch(base + path, {
        method: 'POST', signal, cache: 'no-store', credentials: 'omit', redirect: 'error',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new ApiError(response.status, String(data?.message ?? ''), data ?? {});
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const events = (rest + value).split('\n\n');
        rest = events.pop()!;
        for (const event of events) {
          const data = event.split('\n').filter(line => line.startsWith('data: ')).map(line => line.slice(6)).join('\n');
          if (data === '[DONE]') ended = true;
          else if (event.startsWith('event: error')) throw new ApiError(503, 'AI_UNAVAILABLE');
          else if (data) onPart(JSON.parse(data));
        }
      }
    } catch (error) {
      if (error instanceof ApiError || signal.aborted) throw error;
      throw new ApiError(0);
    }
    if (!ended) throw new ApiError(503, 'AI_UNAVAILABLE');
  };
}

export type Request = <T = unknown>(path: string, method?: string, body?: object) => Promise<T>;

export function client(base: string, token = ''): Request {
  return async (path, method = 'GET', body) => {
    let response: Response;
    let text: string;
    try {
      response = await fetch(base + path, {
        method,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: body && JSON.stringify(body),
      });
      text = await response.text();
    } catch {
      throw new ApiError(0);
    }
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      throw new ApiError(response.ok ? 0 : response.status);
    }
    if (!response.ok) throw new ApiError(response.status, String(data?.message ?? ''), data ?? {});
    return data;
  };
}

/** A PDF or CSV. A plain link would not carry the sign-in. */
export async function fetchFile(url: string, token: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error', headers: { Authorization: 'Bearer ' + token } });
    if (response.ok) return await response.blob();
  } catch {
    throw new ApiError(0);
  }
  const data = await response.json().catch(() => null);
  throw new ApiError(response.status, String(data?.message ?? ''));
}
