import { sharedNote, whenOpen } from './apply';
import { whenGuestCheckout } from './guest-purchase';
import { auTerm, australianMac, cloudMacs, dedicatedIncluded, dedicatedPrice, dedicatedQuote, enterpriseServices, LIGHT_VPN_TRAFFIC_GB, macHours, macPlaces, prepayment, priceFrom, lightPrice, sharedPrice, sharedVpnCountries } from './enterprise';
import { offerById } from './offers';
import type { PageCopy } from './enterprise-pages';
// Prices and rules come from enterprise.ts. No numbers are written out here.

type Pages = Record<'zh' | 'en', PageCopy>;
const dedicated = enterpriseServices[1];
const link = { personal: offerById('basic-vpn').path, team: offerById('team-vpn').path, dedicated: offerById('dedicated-vpn').path, cloudMac: offerById('cloud-mac').path, dedicatedMac: offerById('dedicated-mac').path };
const devices = { zh: 'iPhone、iPad、Android、Mac 和 Windows', en: 'iPhone, iPad, Android, Mac and Windows' };

/** Compares the three VPNs and leads to the page of each. */
export const vpnPage: Pages = {
  zh: {
    title: '企业 VPN：团队账号与固定出口 IP',
    description: whenGuestCheckout('个人、团队和企业专属三种 VPN 放在一起比：谁适合用、有没有固定 IP、怎么收费。共享套餐可在线购买并通过邮箱领取配置。', '个人、团队和企业专属三种 VPN 放在一起比：谁适合用、有没有固定 IP、怎么收费。共享的两种注册后自己就能开通。'),
    lead: '三种 VPN 名字听着差不多，挑起来确实头大。其实只要想清楚两件事：几个人用，对方要不要你报一个固定 IP。',
    audience: {
      title: '你是哪一种情况',
      items: [
        { title: '就我一个人用', text: '选个人 VPN。买一个账号，不用填公司名；只用一个国家，选轻量版更省。', href: link.personal, more: '看个人 VPN' },
        { title: '团队里每人都要用', text: '选基础 VPN（团队）。几个人用就买几个席位，每人一个账号。', href: link.team, more: '看基础 VPN（团队）' },
        { title: '客户要我们报固定 IP', text: '选企业专属 VPN。服务器和固定出口 IP 只给你们公司用。', href: link.dedicated, more: '看企业专属 VPN' },
      ],
    },
    compare: {
      title: '三种 VPN 放在一起看',
      intro: '差别主要在两件事上：服务器是不是只给你们用，以及有没有固定出口 IP。可以理解成合租和整租的区别。',
      columns: ['个人 VPN', '基础 VPN（团队）', '企业专属 VPN'],
      rows: [
        { name: '适合谁', cells: ['个人', '按人数开账号的团队', '需要固定 IP 或独用服务器的公司'] },
        { name: '账号', cells: ['一个人一个账号', '每个员工一个账号', `每个员工一个账号，最多 ${dedicated.seats} 个`] },
        { name: '服务器', cells: ['和其他客户共用', '和其他客户共用', '只给一家公司用'] },
        { name: '服务器在哪里', cells: [`轻量版选 1 个，个人版 4 国同时可用：${sharedVpnCountries.zh}`, `${sharedVpnCountries.zh} 4 国同时可用，每人自己选`, '19 个地点可选，开通前与客服确认'] },
        { name: '流量规则', cells: [`轻量版每付费月 ${LIGHT_VPN_TRAFFIC_GB} GB；个人版不设单人流量上限`, '不设单人流量上限', '按服务器地点设每月 4 TB 或 2 TB 保护阈值（上传和下载合计）'] },
        { name: '固定出口 IP', cells: ['没有', '没有', '有'] },
        { name: '按什么收费', cells: ['每人每月', '每个员工每月', '每台独享服务器每月'] },
        { name: '价格', cells: [`轻量版 ${lightPrice}，个人版 ${sharedPrice}`, `${sharedPrice} 起`, dedicatedPrice] },
        { name: '要填公司名吗', cells: ['不用', '要', '要'] },
      ],
    },
    steps: {
      title: '怎么开通',
      intro: '个人和团队用的共享 VPN 自己开，不用等人。企业专属 VPN 先联系客服，由我们开服务器。',
      items: [
        whenGuestCheckout({ title: '选套餐', text: '轻量版选择一个地区，团队版选择席位数。' }, { title: '注册账号', text: '填邮箱和密码，个人不用填公司。' }),
        whenGuestCheckout({ title: '在线付款', text: '核对报价和交付邮箱，再到托管付款页付款。' }, { title: '充值，点“开通”', text: '选好几个人用，从余额扣一个月，马上生效。' }),
        whenGuestCheckout({ title: '领配置并导入', text: '确认下单邮箱后，复制地区链接或扫码导入。' }, { title: '选国家，连上', text: `${sharedVpnCountries.zh}，扫码导入配置就能连。` }),
      ],
    },
    faq: {
      title: '还拿不准？',
      items: [
        { q: '基础 VPN 和企业专属 VPN 差在哪？', a: '基础 VPN 和其他客户共用服务器，按人收费，没有固定出口 IP。企业专属 VPN 单独给你们公司一台服务器和一个固定出口 IP，按台收费。没人要你报 IP、也不在意共用的话，基础版就够了。' },
        { q: '中国大陆能用吗？', a: '直说：中国大陆跨境连接我们不承诺。如果团队里有人在那边，别默认能用。' },
        { q: '其他地区能用吗？', a: '有些地方对 VPN 有自己的规定，请先确认你所在地区允许使用。拿不准就先问我们，再充值。' },
      ],
    },
    cta: { title: '没人要你们报固定 IP？', text: '那就选共享的，几分钟就能连上。' },
  },
  en: {
    title: 'Business VPN for Teams, with a Fixed IP Option',
    description: 'Compare our individual, team and dedicated VPNs: who each one suits, whether it has a fixed IP and how it is charged. The shared ones you open yourself.',
    lead: 'Three VPNs with similar names are hard to choose between. It comes down to two questions: how many people need it, and has anyone asked you for a fixed IP address?',
    audience: {
      title: 'Which one sounds like you?',
      items: [
        { title: 'It is just for me', text: 'Take the personal VPN. One account, no company name needed. If you only use one country, Light costs less.', href: link.personal, more: 'See the personal VPN' },
        { title: 'Everyone on my team needs it', text: 'Take the basic team VPN. Buy a seat for each person, and each gets their own account.', href: link.team, more: 'See the team VPN' },
        { title: 'A client wants our fixed IP', text: 'Take the dedicated VPN. The server and fixed outbound IP serve your company only.', href: link.dedicated, more: 'See the dedicated VPN' },
      ],
    },
    compare: {
      title: 'The three VPNs side by side',
      intro: 'It mostly comes down to whether the server is yours alone and whether you get a fixed outbound IP. Think share house versus your own place.',
      columns: ['Personal', 'Basic (team)', 'Dedicated'],
      rows: [
        { name: 'Who it suits', cells: ['One person', 'Teams buying accounts by headcount', 'Companies needing a fixed IP or their own server'] },
        { name: 'Accounts', cells: ['One personal account', 'One per employee', `One per employee, up to ${dedicated.seats}`] },
        { name: 'Server', cells: ['Shared with other customers', 'Shared with other customers', 'Your company only'] },
        { name: 'Server locations', cells: [`Light: 1 country; Personal: all 4 countries simultaneously (${sharedVpnCountries.en})`, `All 4 countries simultaneously (${sharedVpnCountries.en}); each person chooses`, '19 locations available, confirmed with us before setup'] },
        { name: 'Traffic', cells: [`Light: ${LIGHT_VPN_TRAFFIC_GB} GB per billing month; Personal: no per-person traffic cap`, 'No per-person traffic cap', '4 TB or 2 TB monthly protection threshold by server location (uploads and downloads combined)'] },
        { name: 'Fixed outbound IP', cells: ['No', 'No', 'Yes'] },
        { name: 'Charged', cells: ['Per person per month', 'Per employee per month', 'Per private server per month'] },
        { name: 'Price', cells: [`Light ${lightPrice}, Personal ${sharedPrice}`, `From ${sharedPrice}`, dedicatedPrice] },
        { name: 'Company name needed', cells: ['No', 'Yes', 'Yes'] },
      ],
    },
    steps: {
      title: 'Getting set up',
      intro: 'You open the shared VPN yourself, for one person or a team, without waiting for anyone. For the dedicated VPN, contact us first and we set up the server.',
      items: [
        whenGuestCheckout({ title: 'Choose a package', text: 'Choose one region for Light, or the number of seats for Team.' }, { title: 'Sign up', text: 'An email address and a password. Individuals need no company.' }),
        whenGuestCheckout({ title: 'Pay online', text: 'Review your quote and delivery email, then continue to hosted payment.' }, { title: 'Top up and choose Open', text: 'Pick the number of people. One month comes out of your balance and it works right away.' }),
        whenGuestCheckout({ title: 'Claim and import', text: 'Verify your order email, then copy a region link or scan its QR code.' }, { title: 'Choose a country and connect', text: `${sharedVpnCountries.en}. Scan the code to load your configuration.` }),
      ],
    },
    faq: {
      title: 'Still not sure?',
      items: [
        { q: 'What is the difference between the basic and dedicated VPN?', a: 'The basic VPN shares servers with other customers, is charged per person and has no fixed IP. The dedicated VPN gives your company its own server and fixed outbound IP, charged per server. If nobody has asked for your IP and sharing is fine, basic will do.' },
        { q: 'Does it work from mainland China?', a: 'Plainly: we do not promise cross-border connections from mainland China. If any of your team are there, do not assume it will work.' },
        { q: 'Does it work anywhere else?', a: 'Some places have their own rules on VPNs, so check that yours allows them. If you are unsure, ask us before you top up.' },
      ],
    },
    cta: { title: 'Nobody asked for a fixed IP?', text: 'Then take the shared one. You can be connected in a few minutes.' },
  },
};

export const personalVpnPage: Pages = {
  zh: {
    title: '个人 VPN：一个人，一个账号',
    description: whenGuestCheckout('自己一个人用的 VPN，不用填公司名，按月收费。轻量版选一个国家，个人版四个国家随时换。选好套餐即可在线购买，付款后通过邮箱领取。', '自己一个人用的 VPN，不用填公司名，按月收费。轻量版选一个国家，个人版四个国家随时换。注册、充值，点“开通”马上能用。'),
    lead: '就你一个人用，不想填公司资料？买一个账号就够了。平时只连一个国家选轻量版，要在几个国家之间换就选个人版。',
    audience: {
      title: '适合你吗',
      items: [
        { title: '只给自己开一个', text: '自由职业、在家办公，或者单纯想自己有个账号，都可以。' },
        whenGuestCheckout({ title: '没有公司，也不想填公司', text: '直接购买时只需要交付邮箱。' }, { title: '没有公司，也不想填公司', text: '注册时选“我自己”，填名字和邮箱就行。' }),
        { title: '同事也要用？', text: '那按人数买更合适，每人一个账号，有人离职还能收回来。', href: link.team, more: '看基础 VPN（团队）' },
      ],
    },
    includes: { title: '买到的是什么', items: ['1 个账号，只给你一个人用', `你自己的一份配置，导入 VPN 应用就能连，支持 ${devices.zh}`, `轻量版：从${sharedVpnCountries.zh}选 1 个国家，每付费月 ${LIGHT_VPN_TRAFFIC_GB} GB 流量`, `个人版：${sharedVpnCountries.zh} 4 个共享区域同时可用、随时切换，不设单人流量上限`, '服务器跟其他客户共用，不含固定出口 IP。对方要你报固定 IP 的话，要选企业专属 VPN'] },
    steps: {
      title: '怎么开通',
      intro: sharedNote.zh,
      items: [
        whenGuestCheckout({ title: '选套餐', text: '轻量版选一个地区，个人版一次包含四区。' }, { title: '注册账号', text: '选“我自己”，填名字、邮箱和密码。' }),
        whenGuestCheckout({ title: '核对报价并付款', text: '填写交付邮箱后，到托管支付页付本期费用。' }, { title: '充值', text: '充够要用的月份，费用按月从余额里扣。' }),
        whenGuestCheckout({ title: '通过邮箱领取', text: '付款确认后，通过下单邮箱领取当前套餐配置。' }, { title: '选套餐，点“开通”', text: '轻量版顺手选好国家。扣一个月费用，马上生效。' }),
        { title: '连上', text: '扫码把配置导入 VPN 应用，打开开关就好。' },
      ],
    },
    faq: {
      title: '常见问题',
      items: [
        whenGuestCheckout({ q: '轻量版选错国家了，能换吗？', a: '轻量版在本期只包含所选地区。需要随时切换地区时，可以购买包含四区的个人版。' }, { q: '轻量版选错国家了，能换吗？', a: '每次续费时可以换一次，月中不能换。急着要用别的国家，可以升级到个人版，这个月没用完的天数会折成钱抵掉。' }),
        { q: '轻量版和个人版的流量有什么区别？', a: `轻量版每付费月包含 ${LIGHT_VPN_TRAFFIC_GB} GB 流量，适合单国轻度使用；个人版可同时使用${sharedVpnCountries.zh} 4 个共享区域，不设单人流量上限。` },
        { q: '能和朋友、同事合用一个账号吗？', a: '一个账号只给一个人用。两个人以上，请选基础 VPN（团队），按人数买。' },
        { q: '有固定 IP 吗？', a: '没有，出口是和其他客户共用的。' },
        { q: '我在中国大陆，能用吗？', a: '中国大陆跨境连接我们不承诺。要在那边用的话，别默认能连上。' },
        whenGuestCheckout({ q: '能不能先用，月底再付？', a: '在线购买须预付本期费用。' }, { q: '能不能先用，月底再付？', a: '不能，要先充值再开通，也不做月结。' }),
      ],
    },
    cta: whenGuestCheckout({ title: '给自己开一个', text: '选好套餐后，使用下单邮箱领取配置。' }, { title: '给自己开一个', text: '一个名字、一个邮箱，几分钟就能连上。' }),
  },
  en: {
    title: 'Personal VPN: One Person, One Account',
    description: 'A VPN account just for you, charged by the month, with no company name needed. Light gives you one country, Personal lets you switch between four.',
    lead: 'It is only you, and there is no company to register. One account is all you need: Light if you always use the same country, Personal if you switch between several.',
    audience: {
      title: 'Is this the right one?',
      items: [
        { title: 'You want one for yourself', text: 'Freelancing, working from home, or simply wanting an account of your own all count.' },
        whenGuestCheckout({ title: 'You have no company to name', text: 'You only need a delivery email to buy online.' }, { title: 'You have no company to name', text: 'Choose “Just me” when you sign up. Your name and email are enough.' }),
        { title: 'Colleagues need it too?', text: 'Buying by headcount fits better: one account each, and you can take one back when someone leaves.', href: link.team, more: 'See the team VPN' },
      ],
    },
    includes: { title: 'What you get', items: ['1 account, for you alone', `Your own configuration to load into the VPN app on ${devices.en}`, `Light: 1 country from ${sharedVpnCountries.en}, with ${LIGHT_VPN_TRAFFIC_GB} GB of traffic per billing month`, `Personal: all 4 shared regions (${sharedVpnCountries.en}) simultaneously, switch any time, with no per-person traffic cap`, 'Servers shared with other customers, with no fixed outbound IP. If someone needs one from you, choose the dedicated VPN'] },
    steps: {
      title: 'Getting set up',
      intro: sharedNote.en,
      items: [
        whenGuestCheckout({ title: 'Choose a package', text: 'Choose one region with Light or get all four with Personal.' }, { title: 'Sign up', text: 'Choose “Just me”, then enter your name, email and a password.' }),
        whenGuestCheckout({ title: 'Review and pay', text: 'Enter your delivery email and pay for this period on the hosted payment page.' }, { title: 'Top up', text: 'Add enough for the months you want. The fee comes out of your balance each month.' }),
        whenGuestCheckout({ title: 'Claim by email', text: 'Once payment is confirmed, use your order email to claim the configurations.' }, { title: 'Choose a plan and open it', text: 'With Light you also choose your country. One month is taken from your balance and it works right away.' }),
        { title: 'Connect', text: 'Scan the code to load your configuration into the VPN app, and switch it on.' },
      ],
    },
    faq: {
      title: 'Common questions',
      items: [
        whenGuestCheckout({ q: 'Can I change the country on Light?', a: 'Light includes the selected region for the purchased period. Choose Personal if you need all four regions.' }, { q: 'Can I change the country on Light?', a: 'Yes, at each renewal, but not in the middle of a month. If you need another country right away, upgrade to Personal: the unused days of the month come off the price.' }),
        { q: 'What is the traffic difference between Light and Personal?', a: `Light includes ${LIGHT_VPN_TRAFFIC_GB} GB per billing month for single-country light use. Personal includes all 4 shared regions (${sharedVpnCountries.en}) simultaneously with no per-person traffic cap.` },
        { q: 'Can I share the account with a friend or colleague?', a: 'One account is for one person. For two people or more, choose the basic team VPN and buy by headcount.' },
        { q: 'Does it come with a fixed IP?', a: 'No. The exit is shared with other customers.' },
        { q: 'I am in mainland China. Will it work?', a: 'We do not promise cross-border connections from mainland China. If that is where you will use it, do not assume it will connect.' },
        whenGuestCheckout({ q: 'Can I use it now and pay later?', a: 'The current period is prepaid when you buy online.' }, { q: 'Can I use it now and pay later?', a: 'No. You top up before you open it, and there is no monthly invoicing.' }),
      ],
    },
    cta: { title: 'Get one for yourself', text: 'A name and an email address, and you can be connected in a few minutes.' },
  },
};

export const teamVpnPage: Pages = {
  zh: {
    title: '基础 VPN（团队）：员工一人一个账号',
    description: '给团队开 VPN：几个人用就买几个席位，员工一人一个账号，离职时席位能收回来再分给别人。按员工人数按月收费。',
    lead: '新同事等着连网络，离职同事的账号还没人收，配置文件在群里传来传去。团队 VPN 就是来收拾这个局面的：一人一个账号，谁在用一清二楚。',
    audience: {
      title: '什么团队适合',
      items: [
        { title: '按人头开账号的团队', text: '几个人用就买几个席位。一个席位，就是一个员工的使用名额。' },
        { title: '经常有人进出的公司', text: '有人离职，席位收回来，给下一位新同事接着用。' },
        { title: '客户要你们报固定 IP？', text: '这一款没有固定 IP，服务器也是共用的。有这个要求，请看企业专属 VPN。', href: link.dedicated, more: '看企业专属 VPN' },
      ],
    },
    includes: { title: '每个席位包含什么', items: ['1 个员工账号，只给这位员工用', `1 份员工自己的配置，支持 ${devices.zh}`, '员工离职后席位可以收回，再分给别人', `4 个共享区域同时可用，员工自己选、随时换：${sharedVpnCountries.zh}`, '不设单人流量上限', '服务器跟其他客户共用，不含固定出口 IP'] },
    steps: {
      title: '怎么开通',
      intro: sharedNote.zh,
      items: [
        whenGuestCheckout({ title: '选择席位数', text: '按使用人数购买，在线报价显示本期总额。' }, { title: '注册公司账号', text: '填公司名、邮箱和密码。' }),
        whenGuestCheckout({ title: '填写邮箱并付款', text: '使用购买人的邮箱确认交付。' }, { title: '选人数', text: '几个人用就选几个，每月多少钱当场看到。' }),
        whenGuestCheckout({ title: '领取各席位配置', text: '付款确认后，购买人通过邮箱领取各席位的直链和二维码。' }, { title: '充值并开通', text: '从余额扣一个月，席位马上就能分。' }),
        whenGuestCheckout({ title: '按席位导入', text: '每席有独立的四区配置。' }, { title: '员工开始用', text: '管理员发邀请，员工接受后就能领到自己的配置。' }),
      ],
    },
    manage: {
      title: '员工进出怎么管',
      intro: whenGuestCheckout('企业客户后台支持管理员分配和收回账号席位。直接购买的配置由购买邮箱领取。', '谁能用、谁该收回，管理员自己说了算，不用在群里到处转发配置文件。'),
      items: [
        { title: '先有企业账号，再给席位', text: '管理员填员工的姓名和邮箱就能建账号，员工会收到设置密码的邮件。有了账号，管理员就能分配席位或发邀请。待接受的邀请也占席位，发错了记得撤掉。' },
        { title: '员工自己领配置', text: '员工登录后点接受，拿到只属于自己的配置，扫码或复制导入 VPN 应用。' },
        { title: '离职一起收回', text: '停用员工账号，VPN 席位一起收回，席位可以给别人。' },
        { title: '续费', text: '套餐到期默认自动续费，可以关掉；余额不够会停用。' },
      ],
    },
    demo: { title: '点一遍，看席位怎么收回', intro: '不用注册，直接把邀请和收回席位的流程点一遍。不收钱，也不会提交任何信息，点错了也没事。' },
    pricing: { title: '价格', intro: `每个员工每月 ${sharedPrice} 起，几个人用就乘以几。${prepayment.zh}` },
    faq: {
      title: '常见问题',
      items: [
        { q: '员工离职了，账号怎么办？', a: '管理员停用该员工的账号，VPN 席位会一起收回，可以再分给新同事。' },
        { q: '团队 VPN 有单人流量上限吗？', a: `没有单人流量上限。每个席位都可以同时使用${sharedVpnCountries.zh} 4 个共享区域。` },
        { q: '两个员工能共用一个席位吗？', a: '不能，一个席位只对应一位员工。不过员工换了，席位可以收回来再分。' },
        { q: '有同事在中国大陆出差，能用吗？', a: '中国大陆跨境连接我们不承诺，出差前别默认能用。' },
        whenGuestCheckout({ q: '能按月底的人数结账吗？', a: '在线购买按席位预付本期费用。' }, { q: '能按月底的人数结账吗？', a: '不能，要先充值，费用从余额里扣，不做月结。' }),
      ],
    },
    cta: whenGuestCheckout({ title: '数一数几个人要用', text: '在线选择席位数，按席位领取独立配置。' }, { title: '数一数几个人要用', text: '选好人数就能开通，同事今天就能连上。' }),
  },
  en: {
    title: 'Team VPN: One Account per Employee',
    description: 'A VPN for your team. Buy a seat for each person, give everyone their own account, and take the seat back when someone leaves. Charged per employee per month.',
    lead: 'A new starter is waiting for access, someone who left still has it, and config files are doing the rounds in the group chat. The team VPN tidies that up: one account each, so you always know who is on it.',
    audience: {
      title: 'Teams it suits',
      items: [
        { title: 'You count accounts by headcount', text: 'Buy as many seats as you have people. One seat is one employee’s place.' },
        { title: 'People come and go', text: 'When someone leaves, their seat comes back for the next new starter.' },
        { title: 'A client wants a fixed IP?', text: 'This one has no fixed IP and runs on shared servers. If you need one, look at the dedicated VPN.', href: link.dedicated, more: 'See the dedicated VPN' },
      ],
    },
    includes: { title: 'What each seat includes', items: ['1 employee account, for that person only', `1 configuration of their own, for ${devices.en}`, 'The right to take the seat back and give it to someone else', `All 4 shared regions available simultaneously, chosen and switched any time: ${sharedVpnCountries.en}`, 'No per-person traffic cap', 'Servers shared with other customers, without a fixed outbound IP'] },
    steps: {
      title: 'Getting set up',
      intro: sharedNote.en,
      items: [
        whenGuestCheckout({ title: 'Choose the number of seats', text: 'Buy one seat per person and see the total for the current period.' }, { title: 'Create a company account', text: 'Your company name, an email address and a password.' }),
        whenGuestCheckout({ title: 'Enter an email and pay', text: 'Use the buyer’s email to verify delivery.' }, { title: 'Choose the number of people', text: 'You see the monthly price at once.' }),
        whenGuestCheckout({ title: 'Claim seat configurations', text: 'After payment confirmation, the buyer uses their email to claim links and QR codes.' }, { title: 'Top up and open', text: 'One month comes out of your balance, and seats are ready to assign.' }),
        whenGuestCheckout({ title: 'Import by seat', text: 'Each seat has its own configurations for all four regions.' }, { title: 'Your people connect', text: 'Your admin sends invitations. Each person accepts and receives their own configuration.' }),
      ],
    },
    manage: {
      title: 'When people join and leave',
      intro: whenGuestCheckout('Administrators manage account seats in the business portal. For direct purchases, the buyer’s email is used to claim the configurations.', 'Your admin decides who gets access and who loses it. No more passing config files around the group chat.'),
      items: [
        { title: 'Account first, then a seat', text: 'Your admin creates an account with a name and an email address, and the employee gets an email to set a password. Your admin then assigns a seat or sends an invitation. A pending invitation still holds a seat, so cancel any sent by mistake.' },
        { title: 'Staff collect their own setup', text: 'They sign in, accept, and scan or copy a configuration that is theirs alone into the VPN app.' },
        { title: 'When someone leaves', text: 'Deactivate their account and the VPN seat comes back with it, ready for someone else.' },
        { title: 'Renewal', text: 'The plan renews automatically unless you switch that off, and stops if your balance runs short.' },
      ],
    },
    demo: { title: 'Click through how a seat comes back', intro: 'No sign-up needed. Invite someone and take the seat back yourself. Nothing is charged and nothing you do is submitted.' },
    pricing: { title: 'Pricing', intro: `From ${sharedPrice} per employee per month, multiplied by the number of people. ${prepayment.en}` },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'What happens to the account when someone leaves?', a: 'Your admin deactivates it. The VPN seat is taken back at the same time and can go to someone new.' },
        { q: 'Is there a per-person traffic cap on Team VPN?', a: `No. There is no per-person traffic cap, and every seat can use all 4 shared regions (${sharedVpnCountries.en}) simultaneously.` },
        { q: 'Can two employees share a seat?', a: 'No, a seat belongs to one employee. When people change, though, you can take it back and assign it again.' },
        { q: 'A colleague is travelling to mainland China. Will it work?', a: 'We do not promise cross-border connections from mainland China. Do not assume it will work on the trip.' },
        whenGuestCheckout({ q: 'Can we be invoiced by headcount at the end of the month?', a: 'Online orders prepay the current period by seat.' }, { q: 'Can we be invoiced by headcount at the end of the month?', a: 'No. You top up first, and the fee comes out of your balance.' }),
      ],
    },
    cta: { title: 'Count who needs it', text: 'Choose the number of people and open it. Your team can connect today.' },
  },
};

export const dedicatedVpnPage: Pages = {
  zh: {
    title: '企业专属 VPN：独享服务器，固定出口 IP',
    description: `给你们公司单独一台 VPN 服务器和一个固定出口 IP，客户系统和代码仓库可以按这个地址放行。按台按月收费，含最多 ${dedicated.seats} 个员工账号。`,
    lead: '客户说：把你们的 IP 发过来，我加白名单。可员工有的在家、有的在办公室，地址天天变，报哪个？企业专属 VPN 给你们一个不变的地址，大家连上以后，对外都从这里出去。',
    audience: {
      title: '什么时候需要它',
      items: [
        { title: '客户系统只放行指定 IP', text: '把固定出口 IP 报给客户，加进白名单（说白了，就是门口的访客名单），员工连上 VPN 就能进。' },
        { title: '代码仓库、后台想锁紧一点', text: '只允许这个地址访问，别的地址进不来。' },
        { title: '不想和别人共用服务器', text: '这台服务器只跑你们一家公司的账号。' },
        { title: '其实没人要你报 IP？', text: '那不用花这个钱，按人数买的基础版就够了。', href: link.team, more: '看基础 VPN（团队）' },
      ],
    },
    includes: { title: '一台独享服务器包含什么', items: [...dedicatedIncluded.zh, '额外席位、更高流量配额或备用服务器单独询价'] },
    steps: {
      title: '怎么开通和使用',
      intro: '前两步都不收钱。',
      items: [
        { title: '告诉我们谁要用', text: '公司名、人数、员工所在地区，再选好希望服务器放在哪里。' },
        { title: '我们确认并报价', text: '确认当地规定和可用的服务器地区，再给正式报价。' },
        { title: '充值，开服务器', text: '充值后，我们为你们公司开好服务器，把固定出口 IP 给你。' },
        { title: '报 IP，连上', text: '把这个 IP 交给客户或仓库管理员加白名单，员工导入自己的配置就能用。' },
      ],
    },
    manage: {
      title: '账号怎么分',
      intro: whenOpen('席位由你们的管理员分配。', '名单由你们的管理员定，自助后台还没开放，有变动告诉我们就行。'),
      items: [
        { title: `最多 ${dedicated.seats} 个员工`, text: '席位按员工姓名分配，每人一份自己的配置。' },
        { title: '有人离职，IP 不用换', text: '停用那个人的账号就好，固定出口 IP 不变，客户那边的白名单也不用改。' },
        { title: '同时在线', text: `${dedicated.seats} 个席位不等于保证 ${dedicated.seats} 个人同时在线。几个人会同时用，申请时写上，我们先帮你看。` },
      ],
    },
    demo: { title: '点一遍，看账号怎么分', intro: '给员工发邀请、收回席位，都可以先试一遍。这里不收钱，也不会提交任何信息。' },
    pricing: { title: '价格', intro: `${dedicatedQuote('zh')}，不按人头加钱。${prepayment.zh}页面上的价格不代表可用的支付币种，结算以正式报价为准。` },
    faq: {
      title: '常见问题',
      items: [
        { q: '固定出口 IP 到底有什么用？', a: '你的团队连上以后，对外都从同一个地址出去，客户系统或代码仓库就可以只放行这一个地址。' },
        { q: '为什么不同地点的流量显示为 4 TB 或 2 TB？什么是保护阈值？', a: '每台独享服务器按所在地区提供每月 4 TB 或 2 TB 双向流量保护阈值（按 UTC 自然月、上传和下载合计，具体见上方 19 个地点列表）。设置保护阈值是为了防止异常跑量或滥用、保障独享带宽稳定。如业务需要更高流量，可联系我们单独报价扩容。' },
        { q: `超过 ${dedicated.seats} 个人，或者需要更高流量怎么办？`, a: '席位和流量配额都可以加，单独报价。人数或用量已经确定会超，申请时直接写清楚。' },
        { q: '人少的话会便宜一点吗？', a: '不会，它按服务器收费。如果只有两三个人用，又不需要固定 IP，基础 VPN（团队）更划算。' },
        { q: '可以换地区吗？', a: '换地区，固定 IP 也会跟着换，客户那边的白名单要重新加。想换的话，请先联系我们。' },
        { q: '员工在中国大陆能连吗？', a: '中国大陆跨境连接我们不承诺，独享服务器也一样。有人在那边，请在申请里写明。' },
        { q: '可以月结吗？', a: '不可以，先充值再使用，费用从余额里扣。' },
      ],
    },
    cta: { title: '先问清客户要什么', text: '要不要固定 IP、几个人要进系统、人在哪里，问到这三件事就可以来申请了。' },
  },
  en: {
    title: 'Dedicated VPN: Your Own Server and Fixed IP',
    description: `One VPN server and one fixed outbound IP for your company only, so client systems and code repositories can allow your address. Per server per month, up to ${dedicated.seats} employees.`,
    lead: 'A client says: send us your IP and we will add it to the allowlist. But half your team is at home, half is in the office, and the address keeps changing. The dedicated VPN gives you one that does not: once connected, everyone goes out through it.',
    audience: {
      title: 'When you need it',
      items: [
        { title: 'A client system only lets known IPs in', text: 'Give the client your fixed outbound IP for their allowlist, which works like a guest list at the door. Staff connect to the VPN and get in.' },
        { title: 'You want to lock down a repository or admin site', text: 'Allow this one address and keep every other one out.' },
        { title: 'You would rather not share a server', text: 'This one runs accounts for your company and nobody else.' },
        { title: 'Nobody has asked for your IP?', text: 'Then save the money. The basic VPN, bought by headcount, will do.', href: link.team, more: 'See the team VPN' },
      ],
    },
    includes: { title: 'What one private server includes', items: [...dedicatedIncluded.en, 'Extra seats, higher traffic allowance or a standby server are quoted separately'] },
    steps: {
      title: 'Setting it up and using it',
      intro: 'The first two steps cost nothing.',
      items: [
        { title: 'Tell us who needs it', text: 'Your company name, headcount, where your people are, and where you would like the server to be.' },
        { title: 'We check and quote', text: 'We confirm the local rules and which server regions are available, then send a formal quote.' },
        { title: 'Top up, and we build the server', text: 'After you top up, we set up the server for your company and give you its fixed outbound IP.' },
        { title: 'Share the IP and connect', text: 'Pass the IP to your client or repository admin for the allowlist. Staff load their own configuration and start.' },
      ],
    },
    manage: {
      title: 'Who gets an account',
      intro: whenOpen('Your admin assigns the seats.', 'Your admin decides who is on the list. You cannot manage it online yourself yet, so just tell us when it changes.'),
      items: [
        { title: `Up to ${dedicated.seats} employees`, text: 'Seats go to named employees, and each has their own configuration.' },
        { title: 'Someone leaves, the IP stays', text: 'Only their account is deactivated. The fixed outbound IP does not change, and neither does your client’s allowlist.' },
        { title: 'Being online together', text: `${dedicated.seats} seats do not guarantee ${dedicated.seats} people online at once. Tell us how many will connect at the same time, and we check first.` },
      ],
    },
    demo: { title: 'Click through how accounts are given out', intro: 'Invite an employee and take the seat back again. Nothing is charged and nothing you do here is submitted.' },
    pricing: { title: 'Pricing', intro: `${dedicatedQuote('en')}, with no charge per head. ${prepayment.en} The currency shown is not necessarily one you can pay in. Your quote confirms the settlement currency.` },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'What is a fixed outbound IP actually good for?', a: 'Once your team is connected, all their traffic leaves from the same address. A client system or code repository can then allow that single address.' },
        { q: 'Why do locations show 4 TB or 2 TB, and what is a protection threshold?', a: 'Each private server includes a 4 TB or 2 TB monthly combined traffic protection threshold depending on the location (counted per UTC calendar month, uploads and downloads combined — see the 19 locations above). The threshold protects dedicated bandwidth stability against abnormal spikes or abuse. If your business genuinely needs higher volume, contact us for a custom quote.' },
        { q: `What if we have more than ${dedicated.seats} people, or need higher traffic?`, a: 'Both seats and traffic allowance can be added and are quoted separately. If you already know you will need more, include the details in your application.' },
        { q: 'Is it cheaper for a small team?', a: 'No, it is charged per server. If only two or three of you need a VPN and nobody wants a fixed IP, the basic team VPN costs less.' },
        { q: 'Can we move the server to another location?', a: 'Moving it changes your fixed IP, so your client would need to update their allowlist. Please contact us before you plan a move.' },
        { q: 'Can staff connect from mainland China?', a: 'We do not promise cross-border connections from mainland China, and a private server does not change that. If anyone is there, say so in your application.' },
        { q: 'Can we pay by monthly invoice?', a: 'No. You top up first, and charges come out of your balance.' },
      ],
    },
    cta: { title: 'Ask your client first', text: 'Do they need a fixed IP, how many of you need to get in, and where are you? With those three answers you are ready to apply.' },
  },
};

export const dedicatedMacPage: Pages = {
  zh: {
    title: '澳洲独立 Mac：按月租一台实体机',
    description: `放在澳洲的实体 Mac，用来做软件开发和测试，租期里只给你一位客户用，每月固定价，不用算小时数。${auTerm.zh}`,
    lead: '天天都要在 Mac 上开发、测试，还得盯着小时数，确实累。这一款是放在澳洲的实体机，租期里只归你，每月一个固定价，开多久都不用算。',
    audience: {
      title: '适合谁',
      items: [
        { title: '每天都要用的开发者', text: '把它当成一台放在远处的工作机，今天没写完，明天接着写。' },
        { title: '想让每月花费固定的团队', text: '不用估这个月要跑多少小时，账好算。' },
        { title: '只是偶尔打个包？', text: `那租云端 Mac 更省，${priceFrom.cloudMac.zh}。`, href: link.cloudMac, more: '看云端 Mac' },
      ],
    },
    includes: { title: '包含什么', items: ['一台放在澳洲的实体 Mac', '租期里只给你一位客户用', '每月固定价，不用算小时数', 'Mac mini、iMac、MacBook Pro 三种可选，价格一样', '具体机型、配置和连接方式，提交后和你确认，合适再付款'] },
    compare: {
      title: '和云端 Mac 怎么选',
      intro: '一个像长租，一个像短租。看你一个月里有多少天真的在用。',
      columns: ['澳洲独立 Mac', '云端 Mac'],
      rows: [
        { name: '适合', cells: ['长期、每天开发和测试', '偶尔用，或集中用几天'] },
        { name: '怎么收费', cells: ['每月固定价', '按天或按小时，看机型'] },
        { name: '价格', cells: [`${australianMac.monthly} / 月`, priceFrom.cloudMac.zh] },
        { name: '至少要买', cells: [auTerm.zh, `${macHours.min} 小时`] },
        { name: '机房', cells: ['澳洲', macPlaces.zh] },
        { name: '机型', cells: ['Mac mini、iMac、MacBook Pro', `${cloudMacs.length} 款可选`] },
      ],
    },
    steps: {
      title: '怎么租、怎么用',
      intro: '租期比较长，所以机器合不合适，付钱之前先说清楚。',
      items: [
        { title: '写清楚你的用途', text: '想要哪种 Mac、用来做什么、要装哪些软件、想从哪天开始。' },
        { title: '我们确认机器', text: '和你说清楚具体机型、配置，还有怎么连接。' },
        { title: '确认后预付', text: auTerm.zh },
        { title: '开通，开始用', text: '按约定的方式连上，之后每天接着用就好。' },
      ],
    },
    faq: {
      title: '常见问题',
      items: [
        { q: '三种 Mac 可以自己选吗？', a: '可以，申请时选 Mac mini、iMac 或 MacBook Pro，还没想好也行。具体机型和配置，提交后和你确认。对内存或 Xcode 版本有要求，写在申请里就好。' },
        { q: '怎么付款？', a: `${auTerm.zh}${prepayment.zh}` },
        { q: '能只租一个月试试吗？', a: `不能。${auTerm.zh}想先试试云上用 Mac 是什么感觉，可以先买 ${macHours.min} 小时的云端 Mac。` },
        { q: '能用来剪视频或日常办公吗？', a: '不能。这台 Mac 用于软件开发和测试，使用前需要同意 Apple 的许可条款。' },
        { q: '机器会和别人共用吗？', a: '不会，租期里只给你一位客户用。' },
        { q: '用得多会加钱吗？', a: '使用时间不另外计费，每月都是固定价。' },
      ],
    },
    cta: { title: '想从哪天开始用？', text: '把开始日期和要装的软件写给我们，我们先看机器合不合适。' },
  },
  en: {
    title: 'Dedicated Mac in Australia, Rented by the Month',
    description: `A physical Mac in Australia for software development and testing, for one customer only, at a fixed monthly price with no hours to count. ${auTerm.en}`,
    lead: 'If you build and test on a Mac every day, watching the hours gets old fast. This is a physical machine in Australia that is yours for the whole rental, at one fixed price a month, however long you leave it running.',
    audience: {
      title: 'Who it is for',
      items: [
        { title: 'Developers who use one every day', text: 'Treat it as your work machine that happens to live elsewhere. Stop tonight, carry on tomorrow.' },
        { title: 'Teams that want a steady bill', text: 'No guessing how many hours this month will take.' },
        { title: 'Only packaging a build now and then?', text: `A cloud Mac costs less: ${priceFrom.cloudMac.en.replace('From', 'from')}.`, href: link.cloudMac, more: 'See cloud Macs' },
      ],
    },
    includes: { title: 'What is included', items: ['One physical Mac located in Australia', 'Yours alone for the whole rental', 'A fixed monthly price, with no hours to count', 'A choice of Mac mini, iMac or MacBook Pro, all at the same price', 'The exact model, configuration and way to connect, confirmed with you before you pay'] },
    compare: {
      title: 'This or a cloud Mac?',
      intro: 'One is a long lease, the other a short stay. Think about how many days a month you would really use it.',
      columns: ['Dedicated Mac', 'Cloud Mac'],
      rows: [
        { name: 'Best for', cells: ['Daily development and testing over months', 'Occasional use, or a few busy days'] },
        { name: 'Charged', cells: ['Fixed price per month', 'By the day or the hour, depending on the model'] },
        { name: 'Price', cells: [`${australianMac.monthly} per month`, priceFrom.cloudMac.en] },
        { name: 'Smallest purchase', cells: [auTerm.en, `${macHours.min} hours`] },
        { name: 'Location', cells: ['Australia', macPlaces.en] },
        { name: 'Models', cells: ['Mac mini, iMac or MacBook Pro', `${cloudMacs.length} to choose from`] },
      ],
    },
    steps: {
      title: 'Renting and using it',
      intro: 'It is a longer commitment, so we settle whether the machine fits before you pay.',
      items: [
        { title: 'Tell us what it is for', text: 'The Mac you want, what you will do on it, the software you need and your start date.' },
        { title: 'We confirm the machine', text: 'You hear the exact model and configuration, and how you connect.' },
        { title: 'Agree and prepay', text: auTerm.en },
        { title: 'Connect and get going', text: 'Connect the way we agreed, and pick up where you left off each day.' },
      ],
    },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'Can I choose which Mac I get?', a: 'Yes. Pick a Mac mini, iMac or MacBook Pro when you apply, or say you are not sure yet. We confirm the exact model and configuration with you afterwards. If you need a certain amount of memory or an Xcode version, put it in your application.' },
        { q: 'How do I pay?', a: `${auTerm.en} ${prepayment.en}` },
        { q: 'Can I try it for one month?', a: `No. ${auTerm.en} To find out what working on a remote Mac is like, start with ${macHours.min} hours on a cloud Mac.` },
        { q: 'Can I use it for video editing or office work?', a: 'No. It is for software development and testing, and you need to accept Apple’s licence terms before use.' },
        { q: 'Is the machine shared?', a: 'No. It serves one customer for the whole rental.' },
        { q: 'Does heavy use cost more?', a: 'Time is not charged separately. The monthly price is fixed.' },
      ],
    },
    cta: { title: 'When would you like to start?', text: 'Send us a start date and the software you need, and we check whether the machine fits.' },
  },
};
