/**
 * Project portfolio — reference cases for the Work page.
 *
 * Categories:
 * - ai-systems → AI products/infrastructure (parent company or clients)
 * - property   → Property marketing sites (real clients)
 * - brand      → Brand identity / design work
 */

export type ProjectCategory = 'ai-systems' | 'property' | 'brand';

export interface ProjectEntry {
  slug: string;
  category: ProjectCategory;
  tags: string[];
  year: number;
  featured: boolean;
  order: number;

  name: string;
  client: string;

  summary: { en: string; zh: string };
  outcomes?: { en: string[]; zh: string[] };
  stack?: string[];
  url?: string;
  cover?: string;
  visible?: boolean;
}

const allProjects: ProjectEntry[] = [
  {
    slug: 'sigmaq',
    category: 'ai-systems',
    tags: ['AI', 'SaaS'],
    year: 2024,
    featured: true,
    order: 2,
    name: 'SigmaQ',
    client: 'Metatree Lab',
    cover: '/work/sigmaq.png',
    summary: {
      en: 'Multi-tenant enterprise assessment SaaS with Stripe subscriptions, LMS integration via webhooks, and an anti-cheat engine. Powers certification prep for IT professionals at scale.',
      zh: '多租户企业级测评 SaaS，带 Stripe 订阅、LMS 集成、防作弊引擎。规模化服务 IT 专业人士的认证备考。',
    },
    outcomes: {
      en: [
        '4-tier subscription (Free / $29 / $49 / Enterprise)',
        'Multi-tenant domain routing ({org}.sigmaq.co)',
        '93 LinkedIn skill assessments + AWS SAA-C03 library',
      ],
      zh: [
        '4 档订阅（免费 / $29 / $49 / 企业）',
        '多租户域名路由（{org}.sigmaq.co）',
        '93 个 LinkedIn 技能测评 + AWS SAA-C03 题库',
      ],
    },
    stack: ['NestJS', 'MongoDB', 'React', 'Stripe', 'AWS'],
    url: 'https://sigmaq.co',
  },
  {
    slug: 'metatown',
    category: 'ai-systems',
    tags: ['AI', 'SaaS', 'Platform'],
    year: 2025,
    featured: true,
    order: 2,
    name: 'MetaTown',
    client: 'Metatree Lab',
    cover: '/work/metatown.png',
    summary: {
      en: 'Online meetings for remote teams, on an island everyone shares. Colleagues in China open it without a VPN, walk up to each other and talk.',
      zh: '远程团队在线上开会的地方：大家在同一座小岛上碰面。中国的同事不用 VPN 就能打开，走近就能说话。',
    },
    outcomes: {
      en: [
        'Remote meetings online with video, voice and screen sharing on a computer',
        'Team members in China open and use it without a VPN',
        'Runs in the browser, with nothing to install',
        'Walk up to a colleague to talk, walk away to stop',
        'Clients join from a link in the invitation email, with no sign-up',
        'Record a meeting on a computer and keep the file yourself',
      ],
      zh: [
        '远程线上开会：视频、语音，在电脑上还能共享屏幕',
        '中国成员不用 VPN 就能打开使用',
        '打开浏览器就能用，不用安装',
        '走近同事就能说话，走开就断',
        '客户点邀请邮件里的链接就进会议，不用注册',
        '在电脑上可以录下会议，文件存在自己手里',
      ],
    },
    stack: ['React', 'Three.js', 'WebRTC', 'WebSocket', 'Go'],
    url: 'https://metatown.ai',
  },

  {
    slug: 'jobpin-ai',
    category: 'ai-systems',
    tags: ['AI', 'SaaS', 'Agent'],
    year: 2025,
    featured: true,
    order: 3,
    name: 'Jobpin AI',
    client: 'Metatree Lab',
    cover: '/work/jobpin-ai.png',
    summary: {
      en: 'AI-powered job matching platform with intelligent agent that searches across the web for hidden opportunities, auto-generates tailored resumes and cover letters, and connects candidates to insider referral networks. Trusted by 100+ companies.',
      zh: 'AI 驱动的智能求职平台。AI Agent 全网搜索隐藏岗位机会，自动生成定制简历和求职信，连接内推人脉网络。已获 100+ 企业信任。',
    },
    outcomes: {
      en: [
        'AI Job Agent scanning web + company networks for off-market roles',
        'Resume & cover letter generator tailored per JD with keyword optimization',
        'Insider referral network connecting candidates to target companies',
        'Daily personalized job recommendations with compatibility scoring',
      ],
      zh: [
        'AI Job Agent 全网 + 企业内网扫描未公开的岗位',
        '按 JD 定制的简历和求职信生成器，带关键词优化',
        '内推人脉网络，连接候选人与目标公司',
        '每日个性化岗位推荐 + 匹配度评分',
      ],
    },
    stack: ['Next.js', 'AI Agent', 'LLM', 'RAG'],
    url: 'https://jobpin.ai',
  },

  {
    slug: 'jracademy-ai',
    category: 'ai-systems',
    tags: ['AI', 'EdTech', 'Platform'],
    year: 2025,
    featured: true,
    order: 4,
    name: 'JR Academy AI',
    client: 'JR Academy',
    cover: '/work/jracademy-learn.png',
    summary: {
      en: 'AI-powered education platform empowering global talent with AI & tech training. Partnered with Atlassian, Google, and AWS. 1000+ cooperative enterprises, bootcamps, P3 incubator, and enterprise training solutions.',
      zh: 'AI 驱动的教育平台，面向全球人才提供 AI 与技术培训。与 Atlassian、Google、AWS 合作，1000+ 合作企业，提供 Bootcamp、P3 孵化器和企业培训方案。',
    },
    outcomes: {
      en: [
        '1000+ cooperative enterprises',
        'Partnerships with Atlassian, Google, AWS',
        'AI-powered bootcamps and P3 incubator program',
        'Enterprise training solutions for global talent',
      ],
      zh: [
        '1000+ 合作企业',
        '与 Atlassian、Google、AWS 合作',
        'AI 驱动的 Bootcamp 与 P3 孵化器',
        '面向全球人才的企业培训方案',
      ],
    },
    stack: ['Next.js', 'NestJS', 'MongoDB', 'AWS', 'AI'],
    url: 'https://jracademy.ai',
  },

  {
    slug: 'afaa',
    category: 'brand',
    tags: ['Association', 'Web', 'Brand'],
    year: 2025,
    featured: false,
    order: 7,
    name: 'AFAA',
    client: 'Australian Federation of AI Associations',
    cover: '/work/afaa.png',
    summary: {
      en: 'Official website for the Australian Federation of AI Associations — connecting academia, industry, and government for AI innovation. 1k+ members joined. Membership portal, events, and community hub.',
      zh: '澳大利亚人工智能协会联合会官网 — 连接学术界、产业界与政府，推动 AI 创新。1000+ 会员加入。会员门户、活动管理与社区中心。',
    },
    outcomes: {
      en: [
        'Membership portal with tiered plans',
        'Events management and registration system',
        '1k+ members onboarded',
        'Connecting academia, industry, and government',
      ],
      zh: [
        '分级会员门户系统',
        '活动管理与报名系统',
        '1000+ 会员入驻',
        '连接学术界、产业界与政府',
      ],
    },
    stack: ['Next.js', 'CMS', 'Membership'],
    url: 'https://afaa.ai',
  },

  {
    slug: 'innovate-future',
    category: 'brand',
    tags: ['EdTech', 'Web', 'Association'],
    year: 2025,
    featured: false,
    order: 12,
    name: 'Innovate Future',
    client: 'Innovate Future Association',
    cover: '/work/innovate-future.png',
    summary: {
      en: 'Platform for an international education association empowering future global innovators. AI-driven education programs, international study tours, career planning, and membership community. Events, partner management, and member portal.',
      zh: '国际教育协会平台，帮助未来的全球创新者成长。AI 驱动的教育项目、国际游学、职业规划与会员社区。活动管理、合作伙伴管理与会员门户。',
    },
    outcomes: {
      en: [
        'AI science & technology education programs',
        'International study tours & cultural exploration',
        'Career planning & industry mentor community',
        'Events, membership, and partner management',
      ],
      zh: [
        'AI 科学与技术教育项目',
        '国际游学与文化探索',
        '职业规划与行业导师社区',
        '活动、会员与合作伙伴管理',
      ],
    },
    stack: ['Next.js', 'CMS', 'Membership'],
    url: 'https://www.innovatefuture.foundation',
  },

  {
    slug: 'qldarch',
    category: 'brand',
    tags: ['Web', 'Archive', 'Research'],
    year: 2014,
    featured: false,
    order: 98,
    name: 'QLD Architecture Archive',
    client: 'University of Queensland',
    cover: '/work/qldarch.png',
    summary: {
      en: 'Digital Archive of Queensland Architecture — a research database preserving the region\'s design history from 1945 onwards. Browse architects, buildings, firms, and articles with timeline, map, and word cloud tools.',
      zh: '昆士兰建筑数字档案馆 — 保存该地区 1945 年以来设计历史的研究数据库。通过时间线、地图和词云工具浏览建筑师、建筑、事务所与文章。',
    },
    outcomes: {
      en: [
        'Thousands of audiovisual and textual records',
        'Research tools: timeline, map, word cloud',
        'Originally part of the Hot Modernism research project',
        'Ongoing development since 2014',
      ],
      zh: [
        '数千条音视频与文本记录',
        '研究工具：时间线、地图、词云',
        '起源于 Hot Modernism 研究项目',
        '2014 年至今持续开发',
      ],
    },
    stack: ['Web', 'Database', 'Research Platform'],
    url: 'https://qldarch.net',
  },

  {
    slug: 'airbotix',
    category: 'ai-systems',
    tags: ['AI', 'EdTech', 'K-12'],
    year: 2025,
    featured: false,
    order: 11,
    name: 'Airbotix',
    client: 'Airbotix',
    cover: '/work/airbotix.png',
    summary: {
      en: 'AI coding education for K-12 students across Australia. Group classes, 1-on-1 tutoring, and Kids OpenCode — a kids-safe AI coding tool built for children, not adults using kids. Australian-built and parent-visible.',
      zh: 'AI 编程教育平台，面向全澳 K-12 学生。小组班课、1 对 1 辅导，以及 Kids OpenCode — 专为孩子打造的儿童安全 AI 编程工具（而非把成人工具塞给孩子）。澳洲自研、家长可见。',
    },
    outcomes: {
      en: [
        'Group classes and 1-on-1 AI coding tutoring',
        'Kids OpenCode — a kids-safe AI coding tool of its own',
        'Parent-visible learning, built for children not adults',
        'Australian-built K-12 EdTech',
      ],
      zh: [
        '小组班课 + 1 对 1 AI 编程辅导',
        'Kids OpenCode — 自研的儿童安全 AI 编程工具',
        '家长可见的学习过程，专为孩子而非成人设计',
        '澳洲自研的 K-12 EdTech',
      ],
    },
    stack: ['AI', 'EdTech', 'AI Tutoring'],
    url: 'https://airbotix.ai',
  },

  {
    slug: 'deeprouter',
    category: 'ai-systems',
    tags: ['AI', 'LLM Gateway', 'API'],
    year: 2026,
    featured: true,
    order: 6,
    name: 'DeepRouter',
    client: 'Metatree Lab',
    cover: '/work/deeprouter.png',
    summary: {
      en: 'Unified AI API gateway for the China market — pay in CNY via WeChat or Alipay to call GPT, Claude, Gemini, DeepSeek, Kimi and Qwen through one API key. No overseas credit card, no per-provider signups, pure pay-as-you-go billing.',
      zh: '面向中国市场的统一 AI API 网关 — 用人民币通过微信或支付宝充值，一个 API key 即可调用 GPT、Claude、Gemini、DeepSeek、Kimi、Qwen 等主流模型。无需海外信用卡、无需逐家注册，纯按量计费。',
    },
    outcomes: {
      en: [
        'One API key for OpenAI, Anthropic, Google, DeepSeek, Kimi, Qwen, xAI',
        'Top up in CNY via WeChat Pay / Alipay from ¥5 — no overseas card',
        'Pay-as-you-go with the exact per-call charge in billing history',
        'Built on AWS; ICP-registered with business invoicing',
      ],
      zh: [
        '一个 API key 接入 OpenAI、Anthropic、Google、DeepSeek、Kimi、Qwen、xAI',
        '人民币微信 / 支付宝充值，¥5 起 — 无需海外信用卡',
        '纯按量计费，每次调用在账单中显示实际花费',
        '基于 AWS 构建；ICP 备案、可开企业发票',
      ],
    },
    stack: ['LLM Gateway', 'Multi-model API', 'AWS', 'WeChat Pay'],
    url: 'https://deeprouter.co',
  },

  {
    slug: 'lingoai',
    category: 'ai-systems',
    tags: ['AI', 'Web3', 'DePIN'],
    year: 2025,
    featured: false,
    order: 10,
    name: 'LingoAI',
    client: 'LingoAI',
    summary: {
      en: 'Decentralised AI language platform bridging human-machine symbiosis. Multilingual data mining across 5,000+ languages, real-time voice translation in 100+ languages, DePIN architecture, and a Web3 translation marketplace with "Speak to Earn" tokenomics.',
      zh: '去中心化 AI 语言平台，连接人机共生。覆盖 5000+ 语言的多语种数据挖掘、100+ 语言实时语音翻译、DePIN 架构，以及带 "Speak to Earn" 代币经济的 Web3 翻译市场。',
    },
    outcomes: {
      en: [
        '5,000+ languages supported via distributed mining',
        'Real-time voice translation in 100+ languages',
        'DePIN edge computing architecture',
        'Web3 translation marketplace (454 languages)',
      ],
      zh: [
        '5000+ 语言分布式挖掘',
        '100+ 语言实时语音翻译',
        'DePIN 边缘计算架构',
        'Web3 翻译市场（454 种语言）',
      ],
    },
    stack: ['AI', 'Web3', 'DePIN', 'NLP', 'Blockchain'],
    url: 'https://lingoai.io',
  },

  {
    slug: 'techscrum',
    category: 'ai-systems',
    tags: ['SaaS', 'Project Management', 'DevTool'],
    year: 2024,
    featured: false,
    order: 99,
    name: 'TechScrum',
    client: 'TechScrum',
    summary: {
      en: 'Agile project management platform built for engineering teams. Scrum boards, sprint planning, backlog management, and team collaboration — designed to streamline software delivery workflows.',
      zh: '面向工程团队的敏捷项目管理平台。Scrum 看板、Sprint 规划、Backlog 管理和团队协作 — 简化软件交付流程。',
    },
    stack: ['React', 'Node.js', 'SaaS'],
    url: 'https://www.techscrumapp.com',
  },

  {
    slug: 'argus-systems',
    category: 'ai-systems',
    tags: ['AI', 'Infrastructure', 'Critical Systems'],
    year: 2025,
    featured: false,
    order: 9,
    name: 'Argus Systems',
    client: 'Argus Systems',
    cover: '/work/argus-systems.png',
    summary: {
      en: 'AI infrastructure for real-world critical systems. Founded by Carnegie Mellon, Georgia Tech, and Harvard veterans with backgrounds in Waymo autonomous vehicles and military intelligence. Resilience-first AI for high-stakes environments.',
      zh: 'AI 基础设施，面向真实世界关键系统。由 Carnegie Mellon、Georgia Tech 和 Harvard 背景的团队创立，拥有 Waymo 自动驾驶和军事情报经验。为高风险环境打造可靠 AI。',
    },
    outcomes: {
      en: [
        'AI resilience for critical infrastructure',
        'Founded by CMU / Georgia Tech / Harvard veterans',
        'Prior experience: Waymo autonomous vehicles as public transit',
        'Military intelligence + autonomous systems pedigree',
      ],
      zh: [
        '关键基础设施的 AI 可靠性',
        'CMU / Georgia Tech / Harvard 背景团队创立',
        '前经历：Waymo 自动驾驶公共交通',
        '军事情报 + 自主系统基因',
      ],
    },
    stack: ['AI', 'Infrastructure', 'Autonomous Systems'],
    url: 'https://argus.systems',
  },

  {
    slug: 'gotocourt',
    category: 'ai-systems',
    tags: ['AI', 'LegalTech', 'Platform'],
    year: 2025,
    featured: false,
    order: 8,
    name: 'Go To Court',
    client: 'Go To Court Lawyers',
    summary: {
      en: "Australia's largest legal service platform. 800+ lawyers, 24/7 AI-powered legal hotline, rapid matching with local specialists. Helped 750,000+ Australians access legal support since 2010.",
      zh: '澳大利亚最大的法律服务平台。800+ 律师、24/7 AI 法律热线、快速匹配本地专家。自 2010 年起已帮助 75 万+ 澳洲人获得法律支持。',
    },
    outcomes: {
      en: [
        '800+ lawyers across all Australian states',
        '24/7 AI-powered free legal hotline',
        '750,000+ Australians helped since 2010',
        '#1 ranked legal service on Product Review (780+ reviews)',
      ],
      zh: [
        '800+ 律师覆盖澳洲所有州',
        '24/7 AI 免费法律热线',
        '自 2010 年帮助 75 万+ 澳洲人',
        'Product Review 法律服务排名第一（780+ 评价）',
      ],
    },
    stack: ['AI', 'Legal Tech', 'Platform'],
    url: 'https://www.gotocourt.com.au',
  },

  {
    slug: 'level3-ai',
    category: 'ai-systems',
    tags: ['AI', 'SaaS', 'Agent'],
    year: 2025,
    featured: false,
    order: 5,
    name: 'Level3 AI',
    client: 'Level3 AI',
    summary: {
      en: 'Conversational AI agents for enterprise customer support and sales across APAC. 95+ languages, 16+ countries, multi-modal (chat, voice, images). Clients report 50-150% efficiency gains and 90-95% CSAT scores within 3 months.',
      zh: '面向亚太企业客服与销售的对话式 AI Agent。支持 95+ 语言、覆盖 16+ 国家、多模态（聊天、语音、图片）。客户 3 个月内效率提升 50-150%，CSAT 达 90-95%。',
    },
    outcomes: {
      en: [
        '95+ languages across 16+ APAC countries',
        '50-150% agent efficiency improvement',
        '80-95% ticket resolution rate',
        '90-95% CSAT within 3 months or money-back',
      ],
      zh: [
        '95+ 语言覆盖 16+ 亚太国家',
        'Agent 效率提升 50-150%',
        '工单解决率 80-95%',
        '3 个月内 CSAT 达 90-95%，否则退款',
      ],
    },
    stack: ['AI Agent', 'NLP', 'Multi-modal', 'Enterprise'],
    url: 'https://www.level3.ai',
  },

  {
    slug: 'dispatch-ai',
    category: 'ai-systems',
    tags: ['AI', 'SaaS'],
    year: 2025,
    featured: false,
    order: 5,
    name: 'Dispatch AI',
    client: 'Metatree Lab',
    summary: {
      en: 'AI-powered dispatch and operations platform. Built to streamline workflows and automate task routing with intelligent agents.',
      zh: 'AI 驱动的调度与运营平台。通过智能 Agent 自动化任务路由，优化工作流效率。',
    },
    stack: ['Next.js', 'AI Agent', 'LLM'],
    url: 'https://getdispatch.ai',
  },

  {
    slug: 'j3-club',
    category: 'brand',
    tags: ['E-commerce', 'Brand', 'Web'],
    year: 2024,
    featured: false,
    order: 6,
    name: 'J3 Club',
    client: 'JR Exclusives',
    cover: '/work/j3-club.png',
    summary: {
      en: 'Full e-commerce store for JR Academy\'s tech-lifestyle merchandise brand. Student discounts, secure checkout, and a curated collection of IT-inspired apparel and accessories.',
      zh: '为 JR Academy 的科技生活方式周边品牌打造的完整电商平台。学生折扣、安全支付，精选 IT 风格服饰与配件。',
    },
    outcomes: {
      en: [
        'Full Shopify-powered e-commerce with custom theme',
        'Student discount and promo code system',
        'Merchandise collection: apparel, bags, accessories, homeware',
        'Mobile-first responsive design',
      ],
      zh: [
        '基于 Shopify 的完整电商 + 定制主题',
        '学生折扣与优惠码系统',
        '周边系列：服饰、包袋、配件、家居',
        'Mobile-first 响应式设计',
      ],
    },
    stack: ['Shopify', 'E-commerce', 'Custom Theme'],
    url: 'https://j3.club',
  },

  {
    slug: 'orens-capital',
    category: 'property',
    tags: ['Property', 'Investment', 'Web'],
    year: 2025,
    featured: false,
    visible: false,
    order: 11,
    name: 'Orens Capital',
    client: 'Orens Capital',
    summary: {
      en: 'Investment fund website for a greenfield land subdivision and development firm. 2,000+ hectares delivered across Australian residential growth corridors. Institutional-grade investor portal with fund offerings and transparency updates.',
      zh: '澳洲绿地土地分割与开发投资基金网站。已成功交付 2000+ 公顷项目，覆盖住宅增长走廊。机构级投资者门户，含基金产品与透明度更新。',
    },
    outcomes: {
      en: [
        '2,000+ hectares of delivered projects',
        'Institutional-grade investor portal',
        'Multiple fund offerings (equity + debt)',
        'Stakeholder transparency and reporting',
      ],
      zh: [
        '2000+ 公顷已交付项目',
        '机构级投资者门户',
        '多基金产品（股权 + 债权）',
        '利益相关方透明度与报告',
      ],
    },
    stack: ['Web', 'CMS', 'Investment Portal'],
    url: 'https://orenscapital.com.au',
  },

  {
    slug: 'forma-property',
    category: 'property',
    tags: ['Property', 'Web'],
    year: 2024,
    featured: true,
    order: 8,
    name: 'Forma Property',
    client: 'Forma Group',
    cover: '/work/forma-property.png',
    summary: {
      en: 'Developer group main site for a Sydney-based property firm. Editorial minimal aesthetic with commercial + residential project showcases and investor-grade positioning.',
      zh: '悉尼一家房地产开发商集团的主站。编辑级极简美学，商业 + 住宅项目集合展示，投资级品牌定位。',
    },
    outcomes: {
      en: [
        'Unified commercial & residential portfolio',
        'Investor-facing brand positioning',
        'Shipped and live in production',
      ],
      zh: [
        '商业与住宅项目统一作品集',
        '面向投资人的品牌定位',
        '已上线生产环境',
      ],
    },
    url: 'https://www.formaproperty.com.au',
  },
];

export const projects = allProjects.filter((p) => p.visible !== false);

export const featuredProjects = projects.filter((p) => p.featured);

export const projectsByCategory = {
  'ai-systems': projects.filter((p) => p.category === 'ai-systems'),
  property: projects.filter((p) => p.category === 'property'),
  brand: projects.filter((p) => p.category === 'brand'),
};

type Locale = 'en' | 'zh';
export const categoryLabel: Record<ProjectEntry['category'], Record<Locale, string>> = {
  'ai-systems': { en: 'AI systems', zh: 'AI 系统' },
  property: { en: 'Property marketing', zh: '房产营销' },
  brand: { en: 'Brand', zh: '品牌与网站' },
};
const tagsZh: Record<string, string> = {
  Platform: '平台', Association: '协会', Web: '网站', Brand: '品牌', Archive: '档案', Research: '研究', 'K-12': '中小学',
  EdTech: '教育科技', LegalTech: '法律科技', 'LLM Gateway': 'LLM 网关', 'Project Management': '项目管理', DevTool: '开发工具',
  Infrastructure: '基础设施', 'Critical Systems': '关键系统', 'E-commerce': '电商', Property: '房产', Investment: '投资',
};
/** Technical words such as AI, SaaS and API stay as they are in Chinese. */
export const tagLabel = (tag: string, locale: Locale) => (locale === 'zh' ? (tagsZh[tag] ?? tag) : tag);
