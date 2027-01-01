import type { Locale } from '../config/site';
import type { Offering } from './apply';
import { aiMembership, aiPriceFrom, aiSetup, aiSetupPrice, australianMac, auTerm, cheapestMac, dedicatedIncluded, dedicatedPrice, enterpriseServices, LIGHT_VPN_TRAFFIC_GB, macDiskGb, macHours, macTraffic, lightPrice, sharedPrice, sharedVpnCountries } from './enterprise';

type Text = Record<Locale, string>;
export type OfferId = 'basic-vpn' | 'team-vpn' | 'dedicated-vpn' | 'cloud-mac' | 'dedicated-mac' | 'ai-membership' | 'ai-setup';
export type Offer = {
  id: OfferId;
  path: string;
  title: Text;
  /** Who it is for, in one sentence. */
  line: Text;
  includes: Record<Locale, string[]>;
  price: Text;
  /** What that price buys. */
  per: Text;
  /** What the application form is told. */
  apply: { offering: Offering; model?: string };
};

const name = (id: Offering): Text => {
  const { zh, en } = enterpriseServices.find(service => service.id === id)!;
  return { zh, en };
};

/** The enterprise services with a page of their own, in the order they are shown. */
export const offers: Offer[] = [
  {
    id: 'basic-vpn',
    path: '/services/enterprise/vpn/individual/',
    title: name('basic-vpn'),
    line: { zh: '自己一个人用，不用填公司名。只用一个国家，选轻量版更省', en: 'Just for you, with no company name needed. Only need one country? Light costs less' },
    includes: {
      zh: ['1 个只归你用的账号', `轻量版 ${lightPrice}：选 1 个国家，每付费月 ${LIGHT_VPN_TRAFFIC_GB} GB 流量`, `个人版 ${sharedPrice}：${sharedVpnCountries.zh} 4 国同时可用，不设单人流量上限`, '服务器和其他客户共用，不含固定出口 IP'],
      en: ['1 account that is yours alone', `Light, ${lightPrice}: 1 country, ${LIGHT_VPN_TRAFFIC_GB} GB per billing month`, `Personal, ${sharedPrice}: all 4 countries (${sharedVpnCountries.en}) simultaneously, no per-person traffic cap`, 'Servers shared with other customers, no fixed outbound IP'],
    },
    price: { zh: `${lightPrice} 起`, en: `From ${lightPrice}` },
    per: { zh: '每人每月', en: 'per person per month' },
    apply: { offering: 'basic-vpn' },
  },
  {
    id: 'team-vpn',
    path: '/services/enterprise/vpn/team/',
    title: name('team-vpn'),
    line: { zh: '给团队用，员工一人一个账号，离职可以收回', en: 'For teams: one account per employee, taken back when they leave' },
    includes: {
      zh: ['几个人用就买几个席位', `${sharedVpnCountries.zh} 4 个共享区域同时可用，随时切换`, '不设单人流量上限', '服务器和其他客户共用，不含固定出口 IP'],
      en: ['One seat for each person who needs it', `All 4 shared regions available simultaneously: ${sharedVpnCountries.en}`, 'No per-person traffic cap', 'Servers shared with other customers, no fixed outbound IP'],
    },
    price: { zh: `${sharedPrice} 起`, en: `From ${sharedPrice}` },
    per: { zh: '每个员工每月', en: 'per employee per month' },
    apply: { offering: 'team-vpn' },
  },
  {
    id: 'dedicated-vpn',
    path: '/services/enterprise/vpn/dedicated/',
    title: name('dedicated-vpn'),
    line: { zh: '客户要求固定 IP，或想要公司独用的服务器', en: 'For a fixed IP, or a server that only your company uses' },
    includes: { zh: [...dedicatedIncluded.zh], en: [...dedicatedIncluded.en] },
    price: { zh: dedicatedPrice, en: dedicatedPrice },
    per: { zh: '每台独享服务器每月', en: 'per private server per month' },
    apply: { offering: 'dedicated-vpn' },
  },
  {
    id: 'cloud-mac',
    path: '/services/enterprise/cloud-mac/',
    title: { zh: '云端 Mac', en: 'Cloud Mac' },
    line: { zh: '手边没有 Mac，也能开发、测试和打包 iOS App', en: 'Build, test and package iOS apps without owning a Mac' },
    includes: {
      zh: ['一台真正的 Mac，用的时候只归你', `${macDiskGb} GB 硬盘，每买 24 小时含 ${macTraffic.gbPerDay} GB 流量`, '没用完的小时数留着下次用'],
      en: ['A real Mac that is yours alone while you use it', `A ${macDiskGb} GB disk, and ${macTraffic.gbPerDay} GB of traffic for every 24 hours`, 'Unused hours stay for next time'],
    },
    price: { zh: `${cheapestMac.starting} 起`, en: `From ${cheapestMac.starting}` },
    per: { zh: `M1 用一整天，${macHours.min} 小时内随便用`, en: `for a full day on an M1, with no hourly charge` },
    apply: { offering: 'remote-mac' },
  },
  {
    id: 'dedicated-mac',
    path: '/services/enterprise/dedicated-mac/',
    title: { zh: australianMac.zh, en: australianMac.en },
    line: { zh: '天天要开发、测试，按月租一台：Mac mini、iMac 或 MacBook Pro', en: 'For daily development and testing: a Mac mini, iMac or MacBook Pro, rented by the month' },
    includes: {
      zh: ['租期里只给你一位客户用', '每月固定价，不用算小时数'],
      en: ['Yours alone for the whole rental', 'One fixed monthly price, no hours to count'],
    },
    price: { zh: australianMac.monthly, en: australianMac.monthly },
    per: { zh: `每月。${auTerm.zh}`, en: `per month. ${auTerm.en}` },
    apply: { offering: 'remote-mac', model: australianMac.id },
  },
  {
    id: 'ai-membership',
    path: '/services/enterprise/ai/',
    title: { zh: aiMembership.zh, en: aiMembership.en },
    line: { zh: '给员工开通 AI 对话和图片生成，一人一个席位', en: 'AI chat and image generation for your staff, one seat each' },
    includes: {
      zh: ['每个席位每月有自己的积分', '管理员可以设上限、看用量、收回席位', '聊天内容公司看不到'],
      en: ['Each seat has its own monthly credits', 'Admins set limits, see usage and take seats back', 'Your company cannot read the chats'],
    },
    price: { zh: `${aiPriceFrom} 起`, en: `From ${aiPriceFrom}` },
    per: { zh: '每个席位每月', en: 'per seat per month' },
    apply: { offering: 'ai-membership' },
  },
  {
    id: 'ai-setup',
    path: '/services/enterprise/ai-setup/',
    title: { zh: aiSetup.zh, en: aiSetup.en },
    line: { zh: '用你自己的邮箱开账号，我们带着你装好、跑通第一个任务', en: 'Open an account with your own email, with help from sign-up to your first task' },
    includes: {
      zh: ['帮忙选套餐、设置付款', '安装 Claude Code 或 Codex', '账号归你自己，身份验证由你本人完成'],
      en: ['Help with choosing a plan and setting up payment', 'Claude Code or Codex installed', 'The account is yours, and you complete any identity check yourself'],
    },
    price: { zh: aiSetupPrice, en: aiSetupPrice },
    per: { zh: '每个账号，一次性服务费，不含官方订阅费', en: 'per account, a one-off service fee. The official subscription is not included' },
    apply: { offering: 'ai-setup' },
  },
];
export const offerById = (id: OfferId) => offers.find(offer => offer.id === id)!;
