import { localizedHref, type Locale } from '../../config/site.ts';
import { accountFeatures, planFeatures } from './account.ts';
import { aiFeatures, macFeatures, moneyFeatures, teamFeatures } from './business.ts';
import { connectFeatures } from './connect.ts';
import type { Feature, FeatureAction, FeatureGroupId, FeatureLink, FeatureStatus, Pair, Text } from './types.ts';

export type { Feature } from './types.ts';
export const FEATURES_PATH = '/features/';
export const featurePath = (slug: string) => `${FEATURES_PATH}${slug}/`;
export const say = (pair: Pair, locale: Locale) => pair[locale === 'zh' ? 0 : 1];

export const features: Feature[] = [...connectFeatures, ...accountFeatures, ...planFeatures, ...teamFeatures, ...aiFeatures, ...macFeatures, ...moneyFeatures];

/** Functions whose page already existed, by the name `related` uses. */
export const existingPages: Record<string, FeatureLink> = {
  hiddify: { path: '/services/enterprise/vpn/hiddify-guide/', group: 'connect', name: ['Hiddify 连接教程', 'Hiddify setup guide'], line: ['四种系统的安装、导入和排障', 'Install, import and fix it on four systems'] },
  individual: { path: '/services/enterprise/vpn/individual/', group: 'plans', name: ['个人 VPN', 'Individual VPN'], line: ['轻量版和四国版怎么选', 'Light or four countries'] },
  compare: { path: '/services/enterprise/vpn/', group: 'plans', name: ['VPN 套餐比较', 'Compare VPN plans'], line: ['个人、团队、企业专属放在一起看', 'Individual, team and dedicated side by side'] },
  team: { path: '/services/enterprise/vpn/team/', group: 'team', name: ['团队 VPN', 'Team VPN'], line: ['一人一个席位，离职可以收回', 'A seat each, taken back when they leave'] },
  dedicated: { path: '/services/enterprise/vpn/dedicated/', group: 'team', name: ['企业专属 VPN', 'Dedicated VPN'], line: ['固定出口 IP，服务器只给你公司用', 'A fixed IP and a server for your company only'] },
  'ai-membership': { path: '/services/enterprise/ai/', group: 'ai', name: ['AI 会员', 'AI membership'], line: ['四档席位的价格和区别', 'The price and contents of four plans'] },
  'ai-setup': { path: '/services/enterprise/ai-setup/', group: 'ai', name: ['协助开通 Claude / Codex', 'Claude and Codex setup'], line: ['账号归你，我们带着装好', 'Your own account, with help to set it up'] },
  'cloud-mac': { path: '/services/enterprise/cloud-mac/', group: 'mac', name: ['云端 Mac', 'Cloud Mac'], line: ['17 款机型、机房和价格', '17 models, their locations and prices'] },
  'dedicated-mac': { path: '/services/enterprise/dedicated-mac/', group: 'mac', name: ['澳洲独立 Mac', 'Dedicated Mac in Australia'], line: ['按月租一台只归你的 Mac', 'A Mac of your own by the month'] },
};

/** What each product page links to. */
export const featuresOf: Record<string, string[]> = {
  vpn: ['collect-config', 'switch-region', 'smart-routing', 'claude-code-terminal', 'web-speed-test', 'auto-renewal', 'service-status', 'team-seats'],
  'basic-vpn': ['light-vpn', 'vpn-trial', 'collect-config', 'switch-region', 'traffic-usage', 'auto-renewal', 'change-light-country', 'upgrade-plan', 'reset-config', 'web-speed-test', 'claude-code-terminal', 'smart-routing'],
  'team-vpn': ['team-seats', 'invite-employees', 'join-company', 'revoke-access', 'team-usage', 'activity-log', 'team-delivery', 'invoices', 'auto-renewal'],
  'dedicated-vpn': ['team-seats', 'invite-employees', 'revoke-access', 'team-usage', 'collect-config', 'service-status', 'bank-transfer', 'auto-renewal'],
  'cloud-mac': ['mac-hours', 'mac-power', 'mac-pause', 'mac-booking', 'mac-desktop', 'mac-screen-sharing', 'mac-ssh', 'mac-team-access'],
  'dedicated-mac': ['bank-transfer', 'invoices', 'spending', 'cloud-mac'],
  'ai-membership': ['ai-chat', 'ai-images', 'ai-keys', 'ai-models', 'ai-seats', 'ai-limits', 'team-usage'],
  'ai-setup': ['subscription-payments', 'subscription-orders', 'claude-code-terminal', 'terminal-proxy', 'ai-health-check'],
};

export const groups: { id: FeatureGroupId; name: Text; text: Text }[] = [
  { id: 'connect', name: { zh: '连接和排障', en: 'Connecting' }, text: { zh: '导入、连接、分流、终端和体检', en: 'Import, connect, route, terminal and checks' } },
  { id: 'account', name: { zh: '账号', en: 'Account' }, text: { zh: '注册、登录、密码和加入公司', en: 'Register, sign in, passwords and joining a company' } },
  { id: 'plans', name: { zh: '套餐和购买', en: 'Plans and buying' }, text: { zh: '选、买、领配置、续费和升级', en: 'Choose, buy, collect, renew and upgrade' } },
  { id: 'team', name: { zh: '团队管理', en: 'Teams' }, text: { zh: '席位、员工、用量和记录', en: 'Seats, people, usage and records' } },
  { id: 'ai', name: { zh: 'AI', en: 'AI' }, text: { zh: '对话、图片、密钥和订阅代买', en: 'Chat, images, keys and subscriptions' } },
  { id: 'mac', name: { zh: '云端 Mac', en: 'Cloud Mac' }, text: { zh: '小时数、开机、连接和授权', en: 'Hours, starting, connecting and access' } },
  { id: 'money', name: { zh: '付款和服务状态', en: 'Payments and status' }, text: { zh: '充值、发票、消费和测速', en: 'Top-ups, invoices, spending and tests' } },
];

export const statusName: Record<FeatureStatus, Text> = {
  live: { zh: '现在能用', en: 'Available now' },
  app: { zh: '桌面 App，还未开放下载', en: 'Desktop app, not yet released' },
  closed: { zh: '还未开放', en: 'Not open yet' },
};

/** A feature or an existing page. Fails the build when a name no longer exists. */
export function featureLink(slug: string, locale: Locale) {
  const feature = features.find(item => item.slug === slug);
  const entry = feature ? { path: featurePath(slug), name: feature.name, line: feature.line } : existingPages[slug];
  if (!entry) throw new Error(`Link to a missing feature: ${slug}`);
  return { href: localizedHref(entry.path, locale), name: say(entry.name, locale), line: say(entry.line, locale), status: feature?.status };
}

const actions: Record<Exclude<FeatureAction, `portal:${string}`>, { path: string; name: Pair }> = {
  individual: { path: '/services/enterprise/vpn/individual/', name: ['看个人 VPN 套餐', 'See individual VPN plans'] },
  team: { path: '/services/enterprise/vpn/team/', name: ['看团队 VPN', 'See Team VPN'] },
  dedicated: { path: '/services/enterprise/vpn/dedicated/', name: ['看企业专属 VPN', 'See Dedicated VPN'] },
  vpn: { path: '/services/enterprise/vpn/', name: ['比较 VPN 套餐', 'Compare VPN plans'] },
  ai: { path: '/services/enterprise/ai/', name: ['看 AI 会员', 'See AI membership'] },
  mac: { path: '/services/enterprise/cloud-mac/', name: ['选机型并申请', 'Choose a Mac and apply'] },
  guide: { path: '/services/enterprise/vpn/hiddify-guide/', name: ['看连接教程', 'Read the setup guide'] },
};
const portalNames: Record<string, Pair> = {
  register: ['注册账号', 'Create an account'],
  'forgot-password': ['找回密码', 'Reset my password'],
  topups: ['去充值', 'Go to top-ups'],
  'proxy-pay': ['去选订阅', 'Choose a subscription'],
};
export function actionLink(action: FeatureAction, locale: Locale) {
  if (action.startsWith('portal:')) {
    const view = action.slice('portal:'.length);
    return { href: `${localizedHref('/services/enterprise/portal/', locale)}?view=${view}`, label: say(portalNames[view] ?? ['登录后打开', 'Sign in and open it'], locale) };
  }
  const { path, name } = actions[action as keyof typeof actions];
  return { href: localizedHref(path, locale), label: say(name, locale) };
}
