import type { Locale } from '../config/site';
import { aiPriceFrom, aiSetupPrice, priceFrom } from './enterprise';
import { offerById, type OfferId } from './offers';
import { services } from './services';

type Text = Record<Locale, string>;
export type MenuItem = { path: string; title: Text; text?: Text; price?: Text; /** Shown under the entry. */ children?: MenuItem[] };
export type MenuGroup = { path: string; title: Text; items: MenuItem[] };

/** One service on its page. Fails the build when the slug no longer exists. */
function service(page: string, slug: string): MenuItem {
  const entry = services.find(item => item.slug === slug);
  if (!entry) throw new Error(`Menu links to a missing service: ${slug}`);
  return { path: `${page}#${slug}`, title: entry.title };
}

const offer = (id: OfferId, title: Text): MenuItem => ({ path: offerById(id).path, title });

// Both languages use this menu, so they always have the same entries in the same order.
export const vpnLink: MenuItem = {
  path: '/services/enterprise/vpn/',
  title: { zh: '企业 VPN', en: 'Business VPN' },
  text: { zh: '员工一人一个账号，可选固定 IP', en: 'One account per person, with a fixed IP option' },
  price: priceFrom.sharedVpn,
  children: [
    offer('basic-vpn', { zh: '个人', en: 'Individual' }),
    offer('team-vpn', { zh: '团队', en: 'Team' }),
    offer('dedicated-vpn', { zh: '企业专属', en: 'Dedicated' }),
  ],
};
export const cloudMacLink: MenuItem = {
  path: '/services/enterprise/cloud-mac/',
  title: { zh: '云端 Mac', en: 'Cloud Mac' },
  text: { zh: '没有 Mac 也能做 iOS 开发', en: 'Build for iOS without owning a Mac' },
  price: priceFrom.cloudMac,
};

export const serviceMenu: MenuGroup[] = [
  {
    path: '/services/enterprise/',
    title: { zh: '企业服务', en: 'Enterprise services' },
    items: [
      vpnLink,
      cloudMacLink,
      {
        ...offer('dedicated-mac', offerById('dedicated-mac').title),
        text: { zh: '一位客户独用一台实体机，按月固定价', en: 'A physical Mac for one customer at a fixed monthly price' },
        price: priceFrom.australianMac,
      },
      {
        ...offer('ai-membership', offerById('ai-membership').title),
        text: { zh: '员工一人一个席位，用量看得见', en: 'One seat per person, with usage you can see' },
        price: { zh: `${aiPriceFrom} / 月起`, en: `From ${aiPriceFrom} per month` },
      },
      {
        ...offer('ai-setup', offerById('ai-setup').title),
        text: { zh: '账号归你自己，我们带着装好、跑通', en: 'Your own account, with help until it works' },
        price: { zh: `${aiSetupPrice} / 个账号`, en: `${aiSetupPrice} per account` },
      },
      {
        path: '/services/enterprise/',
        title: { zh: '企业服务总览', en: 'All enterprise services' },
        text: { zh: 'VPN、Mac、AI 模型支持、CompanyOS 和 MetaTown', en: 'VPN, Macs, AI model support, CompanyOS and MetaTown' },
        price: priceFrom.enterprise,
      },
    ],
  },
  {
    path: '/services/ai/#build',
    title: { zh: 'AI 开发', en: 'AI development' },
    items: ['ai-agent-development', 'rag-knowledge-systems', 'custom-llm-applications', 'ai-strategy-sprint'].map(slug => service('/services/ai/', slug)),
  },
  {
    path: '/services/ai/#adopt',
    title: { zh: 'AI 落地与培训', en: 'AI rollout and training' },
    items: ['claude-cowork-setup', 'ai-agent-workflow-automation', 'ai-tools-rollout', 'enterprise-ai-training'].map(slug => service('/services/ai/', slug)),
  },
  {
    path: '/services/digital-employee/',
    title: { zh: '数字员工', en: 'Digital employees' },
    items: [
      ...['digital-employee-core', 'digital-employee-pilot', 'enterprise-memory-platform'].map(slug => service('/services/digital-employee/', slug)),
      { path: '/services/digital-employee/use-cases/', title: { zh: '应用场景', en: 'Use cases' } },
    ],
  },
  {
    path: '/services/property/',
    title: { zh: '房产营销', en: 'Property marketing' },
    items: ['developer-website', 'project-landing-page', 'brand-identity', 'ai-marketing-collateral'].map(slug => service('/services/property/', slug)),
  },
];
