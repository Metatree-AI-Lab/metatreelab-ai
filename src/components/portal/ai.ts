import type { Locale } from '../../config/site';
import { timesFor } from '../../data/ai-models.ts';
import { money, translate, type T } from './text.ts';

/** AI seats and usage. No requests in here: the pages for visitors use it as well. */
export type AiPlanId = 'starter' | 'plus' | 'pro' | 'max';
export type AiTerm = 'month' | 'year';
export type AiPlan = { id: AiPlanId; name: string; credits: number; images: number; monthCents: number; yearCents: number };
export type AiModel = { id: string; name: string; kind: 'text' | 'image'; from: AiPlanId; /** Of one ordinary question with its answer, or of one image. */ credits?: number };
export type AiSeat = {
  id: string; plan: AiPlanId; name: string; term: AiTerm;
  userId: string | null; assignedAt: string | null; autoRenew: boolean;
  monthStart: string; monthEnd: string; paidUntil: string;
  credits: number; used: number; images: number; imagesUsed: number;
};
export type AiSeatRow = AiSeat & {
  /** What the current term cost and what the next one will. */
  priceCents: number; renewCents: number;
  upgrades: { plan: AiPlanId; cents: number }[];
};
/** The caller's own seat. `limit` was set by an administrator, `ownUsed` counts against it. */
export type AiOwn = AiSeat & {
  limit: number | null; ownUsed: number; models: string[];
  /** What a new chat starts with. */
  defaultModel?: string;
  /** For the example of a key. */
  keyModel?: string;
  /** No longer offered; whoever chose one before can go on using it. */
  olderModels?: AiModel[];
};
export type AiOverview = {
  admin: boolean;
  models: AiModel[];
  mine: AiOwn | null;
  /** Empty while employees cannot make keys. */
  keys: { address: string };
  /** Administrators only. */
  plans?: AiPlan[];
  seats?: AiSeatRow[];
  limits?: { userId: string; credits: number }[];
  balanceCents?: number;
};
export type AiKey = { id: string; name: string; tail: string; createdAt: string; lastUsedAt: string | null };
export type Message = { role: 'user' | 'assistant'; content: string };

/** The models of a plan: its own and those of every plan below it. */
export function modelsOf(plan: AiPlanId, plans: Pick<AiPlan, 'id'>[], models: AiModel[]) {
  const level = (id: string) => plans.findIndex(item => item.id === id);
  return models.filter(model => level(model.from) <= level(plan));
}
/** How many ordinary questions a month a plan is good for: with its dearest model and with its cheapest. */
export function usesOf(plan: Pick<AiPlan, 'id' | 'credits'>, plans: Pick<AiPlan, 'id'>[], models: AiModel[]) {
  const priced = modelsOf(plan.id, plans, models).filter((model): model is AiModel & { credits: number } => model.kind === 'text' && Boolean(model.credits));
  const sorted = [...priced].sort((a, b) => b.credits - a.credits);
  return [...new Set([sorted[0], sorted.at(-1)])].flatMap(model => (model ? [{ name: model.name, times: timesFor(plan.credits, model.credits) }] : []));
}

export type AiSeatActions = {
  buy: (plan: AiPlanId, term: AiTerm, quantity: number, unitCents: number) => Promise<unknown>;
  assign: (seat: string, userId: string | null) => Promise<unknown>;
  upgrade: (seat: string, plan: AiPlanId, cents: number) => Promise<unknown>;
  autoRenew: (seat: string, on: boolean) => Promise<unknown>;
  limit: (userId: string, credits: number | null) => Promise<unknown>;
};

export const count = (value: number) => value.toLocaleString('en-AU');
export const priceOf = (plan: AiPlan, term: AiTerm) => (term === 'year' ? plan.yearCents : plan.monthCents);
export const termName = (term: AiTerm, t: T) => (term === 'year' ? t('年付', 'Yearly') : t('月付', 'Monthly'));
export const perTerm = (cents: number, term: AiTerm, t: T) => money(cents) + (term === 'year' ? t(' / 年', ' / year') : t(' / 月', ' / month'));

/** The models to choose from. One that is no longer offered stays for whoever used it last (`before`). */
export const chatModels = (own: AiOwn, models: AiModel[], before: string) => [
  ...models.filter(model => model.kind === 'text' && own.models.includes(model.id)),
  ...(own.olderModels ?? []).filter(model => model.id === before),
];
/** A model that was switched off gives way to the default one. */
export function startWith(own: AiOwn, texts: AiModel[], wanted: string) {
  const has = (id?: string) => texts.find(model => model.id === id)?.id;
  return has(wanted) ?? has(own.defaultModel) ?? texts[0]?.id ?? '';
}

/** What this person can still use this month. */
export function leftOf({ credits, used, limit, ownUsed }: AiOwn) {
  const seat = Math.max(0, credits - used);
  return limit === null ? seat : Math.max(0, Math.min(seat, limit - ownUsed));
}

/** Refusals of the AI service. Nothing is ever charged beyond the seat, so every one of them says so where it could be doubted. */
export function aiErrors(t: T): Record<string, string> {
  return {
    AI_SEAT_REQUIRED: t('你还没有 AI 席位，请让企业管理员分配。', 'You have no AI seat yet. Ask your company administrator for one.'),
    AI_SEAT_RENEWING: t('席位正在换到新的一个月，请过一两分钟再试。', 'The seat is moving to its new month. Try again in a minute or two.'),
    AI_MODEL_NOT_AVAILABLE: t('这个模型现在不开放，请换一个。没有扣积分。', 'This model is not available right now. Choose another one. No credits were used.'),
    AI_PLAN_TOO_LOW: t('你的席位不含这个模型，请换一个，或者让管理员升级席位。', 'Your seat does not include this model. Choose another one, or ask your administrator to upgrade it.'),
    AI_CREDITS_USED_UP: t('这个月的积分用完了，下个月会重新算。急用的话让管理员升级席位。', 'This month’s credits are used up. They start again next month, or your administrator can upgrade the seat.'),
    AI_LIMIT_REACHED: t('已经用到管理员给你设的每月上限。', 'You have reached the monthly limit your administrator set.'),
    AI_CREDITS_TOO_LOW: t('剩下的积分不够回答这么长的内容，可以新开一个对话，或者换便宜的模型。没有扣积分。', 'There are not enough credits left for a conversation this long. Start a new one or choose a smaller model. No credits were used.'),
    AI_IMAGES_USED_UP: t('这个月的图片张数用完了。', 'This month’s images are used up.'),
    AI_REQUEST_TOO_LONG: t('内容太长了，请删短一些，或者新开一个对话。没有扣积分。', 'This is too long. Shorten it or start a new conversation. No credits were used.'),
    AI_REQUEST_INVALID: t('这条内容发不出去，请改一下再试。没有扣积分。', 'This message could not be sent. Change it and try again. No credits were used.'),
    AI_REQUEST_REPEATED: t('这条已经发过了。', 'This was sent already.'),
    AI_CHANNEL_BUSY: t('这个模型现在用的人太多，请过一会儿再试，或者换一个。没有扣积分。', 'This model is very busy right now. Try again shortly or choose another one. No credits were used.'),
    AI_TOO_MANY_REQUESTS: t('发得太快了，请等一下再试。没有扣积分。', 'Too many requests at once. Wait a moment and try again. No credits were used.'),
    AI_UNAVAILABLE: t('AI 服务暂时连不上，请过一会儿再试。没有回答就不扣积分。', 'The AI service cannot be reached right now. Try again shortly. Without an answer, no credits are used.'),
    AI_NOT_OPENED: t('席位没有开通，没有扣款，请过一会儿再试。', 'The seats were not opened and you were not charged. Try again shortly.'),
    AI_SEAT_TAKEN: t('这位员工已经有 AI 席位了。一个人只用一个席位。', 'This employee already has an AI seat. Each person uses one.'),
    AI_SEAT_CHANGED: t('席位刚刚变了，页面已刷新，请核对后再操作。', 'The seat has just changed. The page has been refreshed, so check before trying again.'),
    AI_ORDER_RUNNING: t('上一次购买还在处理，请等一两分钟再刷新。不会重复扣款。', 'Your last purchase is still being processed. Refresh in a minute or two. You are not charged twice.'),
    AI_ORDER_FAILED: t('上一次购买没有完成，没有扣款，请重新购买。', 'Your last purchase did not go through and you were not charged. Please buy again.'),
    AI_TOO_MANY_KEYS: t('最多 5 把密钥，请先停用一把。', 'You can have up to 5 keys. End one first.'),
    PRICE_CHANGED: t('价格刚刚更新了，没有扣款。请看清新价格再买。', 'The price has just changed and you were not charged. Check the new price before you buy.'),
    NO_SUCH_EMPLOYEE: t('没有找到这位员工，或者账号已停用。', 'This employee was not found, or the account is disabled.'),
  };
}

export type UsageRange = { from: string; to: string; tz: string };
export type UsagePerson = {
  id: string; name: string; email: string; admin: boolean; active: boolean;
  ai: { plan: AiPlanId; term: AiTerm; priceCents: number; credits: number; seatUsed: number; used: number; monthEnd: string } | null;
  aiLimit: number | null;
  aiKeyUsedAt: string | null;
  vpn: { plan: string; region: string; state: 'invited' | 'accepted' | 'configured' | 'paused'; configuredAt: string | null }[];
};
export type UsageAlert = { kind: string; userId?: string; at?: string; value: number; usual?: number; plan?: string; region?: string };
export type Usage = UsageRange & {
  people: UsagePerson[];
  ai: { userId: string; day: string; model: string; from: 'portal' | 'key'; requests: number; credits: number }[];
  macs: {
    id: string; userId: string | null; mac: string; region: string | null; state: string; startedAt: string; endedAt: string | null;
    usedMinutes: number; chargedMinutes: number; trafficBytes: number;
  }[];
  /** The company's own gateway as a whole; there is no counter per person. */
  vpn: { day: string; region: string; inbound: number; outbound: number }[];
  /** One line per person and month for what is older than a year. */
  older: { month: string; service: 'ai' | 'mac' | 'vpn'; userId: string | null; item: string; count: number; credits: number; minutes: number; bytes: number }[];
  alerts: UsageAlert[];
};
export type Activity = { id: string; by: string; action: string; target: string | null; facts: Record<string, string | number | boolean | null>; at: string };

export const seatFee = (person: UsagePerson) => (person.ai ? Math.round(person.ai.priceCents / (person.ai.term === 'year' ? 12 : 1)) : 0);

/** What the company can see. `own` speaks to the employee, otherwise about them. */
export function seen(lang: Locale, own = false) {
  const t = translate(lang);
  return {
    yes: [
      t('AI：每天用了哪个模型、几次、多少积分，以及密钥最近一次使用时间', 'AI: models used each day, number of requests and credits, and when a key was last used'),
      t('云端 Mac：开了哪台、开始和结束时间、扣了多少小时、用了多少流量', 'Cloud Mac: which Mac was started, when it started and ended, the hours taken and the data used'),
      t('VPN：有没有席位、有没有领配置', 'VPN: who has a seat and whether they have collected their configuration'),
      own ? t('VPN 测速：只有你自己点了测速才有，记下时间、节点、速度，以及按 IP 推算的城市', 'VPN speed tests, only when you start one: the time, the server, the speeds and the city your IP address points to')
        : t('VPN 测速：只有员工自己点了测速才有，记下时间、节点、速度，以及按 IP 推算的城市', 'VPN speed tests, only when an employee starts one: the time, the server, the speeds and the city their IP address points to'),
    ],
    no: own ? [
      t('你访问了哪些网站和网址', 'The websites and addresses you visit'),
      t('你和 AI 聊了什么、生成了什么图片', 'What you ask the AI, its answers and the images you make'),
      t('你的文件、电脑画面和键盘输入', 'Your files, your screen and what you type'),
    ] : [
      t('员工访问了哪些网站和网址', 'The websites and addresses employees visit'),
      t('员工和 AI 聊了什么、生成了什么图片', 'What employees ask the AI, its answers and the images they make'),
      t('员工的文件、电脑画面和键盘输入', 'Employees’ files, their screens and what they type'),
    ],
  };
}
