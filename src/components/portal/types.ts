import type { AiOverview } from './ai';
import type { AdminPlan, ApiError, Billing, Macs, Person, PlanId, Request, Stream } from './api';
import type { Ledger } from './ledger';
import type { ProxyOverview } from './proxy-pay';
import type { Question } from './ui';

export type Go = (query: Record<string, string>, replace?: boolean) => void;
/** What a card needs from the page around it. */
export type Page = {
  /**
   * Runs one change, then reloads. Resolves to whether the change went through.
   * `background` keeps the page usable while the server is still working on it.
   */
  act: (task: () => Promise<unknown>, done?: string | (() => string), explain?: (error: ApiError) => string | undefined, background?: boolean) => Promise<boolean>;
  refresh: () => Promise<void>;
  /** 'other' is the question's second choice. */
  ask: (question: Question) => Promise<boolean | 'other'>;
  busy: boolean;
  go: Go;
};
export type Tools = Page & {
  request: Request;
  /** Saves a file of the server in the downloads folder. */
  download: (path: string, name: string) => Promise<boolean>;
  stream: Stream;
  /**
   * Kept until a start or a plan purchase is settled, so sending it again cannot run or charge it twice.
   */
  requestIds: Record<string, string>;
  /** For purchases the server refuses until the current terms are accepted: asks, then sends the same request again. */
  consented: <R>(send: () => Promise<R>) => Promise<R>;
};
export type MacActions = {
  acceptTerms: (version: string) => Promise<unknown>;
  buy: (model: string, hours: number) => Promise<unknown>;
  swap: (from: string, to: string) => Promise<unknown>;
  /** With `at`, a start in advance. */
  start: (model: string, at?: Date) => Promise<unknown>;
  cancelBooking: (id: string) => Promise<unknown>;
  pause: (id: string) => Promise<unknown>;
  resume: (id: string) => Promise<unknown>;
  stop: (id: string) => Promise<unknown>;
  keep: (id: string, keepMachine: boolean) => Promise<unknown>;
};
export type StaffActions = {
  /** The server sends a link to set a password to the address. Leave out where no account can be created. */
  create?: (person: { name: string; email: string; role: 'admin' | 'member' }) => Promise<unknown>;
  invite: (plan: PlanId, email: string) => Promise<unknown>;
  revoke: (plan: PlanId, id: string) => Promise<unknown>;
  allowMac: (id: string, allowed: boolean) => Promise<unknown>;
  disable: (id: string) => Promise<unknown>;
};
export type Admin = {
  /** Two for a company, only the standalone one for a personal account. */
  plans: Partial<Record<PlanId, AdminPlan>>;
  company: string;
  personal: boolean;
  /** null while invoices are not open here. */
  billing: Billing | null;
  macs: Macs;
  /** null while the account API is not available. */
  people: Person[] | null;
  /** null while AI membership is closed. */
  ai: AiOverview | null;
  /** null while we do not pay subscriptions for customers here. */
  proxyPay: ProxyOverview | null;
  /** Whether usage is recorded and can be shown. */
  monitor: boolean;
  /** Speed tests of the VPN are open. */
  speed: boolean;
  /** Address of the server, for the speed test. */
  api: string;
  ledger: Ledger;
  query: URLSearchParams;
  tools: Tools;
};
