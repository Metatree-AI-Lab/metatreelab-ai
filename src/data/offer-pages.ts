import { applyNote, whenOpen } from './apply';
import { auTerm, australianMac, cloudMacs, dedicatedPrice, dedicatedQuote, enterpriseServices, macHours, prepayment, priceFrom, sharedPrice, sharedVpnCountries } from './enterprise';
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
    description: '个人、团队和企业专属三种 VPN 放在一起比：谁适合用、有没有固定 IP、怎么收费。看完就知道该申请哪一种。',
    lead: '三种 VPN 名字听着差不多，挑起来确实头大。其实只要想清楚两件事：几个人用，对方要不要你报一个固定 IP。',
    audience: {
      title: '你是哪一种情况',
      items: [
        { title: '就我一个人用', text: '选单独 VPN（个人）。买一个账号，不用填公司名。', href: link.personal, more: '看单独 VPN（个人）' },
        { title: '团队里每人都要用', text: '选基础 VPN（团队）。几个人用就买几个席位，每人一个账号。', href: link.team, more: '看基础 VPN（团队）' },
        { title: '客户要我们报固定 IP', text: '选企业专属 VPN。服务器和固定出口 IP 只给你们公司用。', href: link.dedicated, more: '看企业专属 VPN' },
      ],
    },
    compare: {
      title: '三种 VPN 放在一起看',
      intro: '差别主要在两件事上：服务器是不是只给你们用，以及有没有固定出口 IP。可以理解成合租和整租的区别。',
      columns: ['单独 VPN（个人）', '基础 VPN（团队）', '企业专属 VPN'],
      rows: [
        { name: '适合谁', cells: ['个人', '按人数开账号的团队', '需要固定 IP 或独用服务器的公司'] },
        { name: '账号', cells: ['一个人一个账号', '每个员工一个账号', `每个员工一个账号，最多 ${dedicated.seats} 个`] },
        { name: '服务器', cells: ['和其他客户共用', '和其他客户共用', '只给一家公司用'] },
        { name: '服务器在哪里', cells: [`${sharedVpnCountries.zh}，随时换`, `${sharedVpnCountries.zh}，每人自己选`, '开通前和你们一起定一个地点'] },
        { name: '固定出口 IP', cells: ['没有', '没有', '有'] },
        { name: '按什么收费', cells: ['每人每月', '每个员工每月', '每台独享服务器每月'] },
        { name: '价格', cells: [`${sharedPrice} 起`, `${sharedPrice} 起`, dedicatedPrice] },
        { name: '要填公司名吗', cells: ['不用', '要', '要'] },
      ],
    },
    steps: {
      title: '申请到开通',
      intro: '三种 VPN 都是这个顺序。先聊清楚再付钱，不用担心充了值才发现你们那边开不了。',
      items: [
        { title: '提交申请', text: '告诉我们几个人用、人在哪个地区。' },
        { title: '我们确认并报价', text: '看当地规定能不能提供，能开再给报价。' },
        { title: '充值并开通', text: '确认报价后再充值，我们来开通。' },
      ],
    },
    faq: {
      title: '还拿不准？',
      items: [
        { q: '基础 VPN 和企业专属 VPN 差在哪？', a: '基础 VPN 和其他客户共用服务器，按人收费，没有固定出口 IP。企业专属 VPN 单独给你们公司一台服务器和一个固定出口 IP，按台收费。没人要你报 IP、也不在意共用的话，基础版就够了。' },
        { q: '中国大陆能用吗？', a: '直说：中国大陆跨境连接我们不承诺。如果团队里有人在那边，申请时请写明，别默认能用。' },
        { q: '其他地区都能开吗？', a: '先告诉我们团队在哪里，我们按当地规定确认能不能提供，确认之后再谈开通。' },
      ],
    },
    cta: { title: '说说你们的情况', text: '几个人用、人在哪里、要不要固定 IP，把这三件事写给我们，拿不准选哪种也没关系。' },
  },
  en: {
    title: 'Business VPN for Teams, with a Fixed IP Option',
    description: 'Compare our individual, team and dedicated VPNs: who each one suits, whether it has a fixed IP and how it is charged. Then apply for the one you need.',
    lead: 'Three VPNs with similar names are hard to choose between. It comes down to two questions: how many people need it, and has anyone asked you for a fixed IP address?',
    audience: {
      title: 'Which one sounds like you?',
      items: [
        { title: 'It is just for me', text: 'Take the standalone VPN. One account, no company name needed.', href: link.personal, more: 'See the standalone VPN' },
        { title: 'Everyone on my team needs it', text: 'Take the basic team VPN. Buy a seat for each person, and each gets their own account.', href: link.team, more: 'See the team VPN' },
        { title: 'A client wants our fixed IP', text: 'Take the dedicated VPN. The server and fixed outbound IP serve your company only.', href: link.dedicated, more: 'See the dedicated VPN' },
      ],
    },
    compare: {
      title: 'The three VPNs side by side',
      intro: 'It mostly comes down to whether the server is yours alone and whether you get a fixed outbound IP. Think share house versus your own place.',
      columns: ['Standalone (individual)', 'Basic (team)', 'Dedicated'],
      rows: [
        { name: 'Who it suits', cells: ['One person', 'Teams buying accounts by headcount', 'Companies needing a fixed IP or their own server'] },
        { name: 'Accounts', cells: ['One personal account', 'One per employee', `One per employee, up to ${dedicated.seats}`] },
        { name: 'Server', cells: ['Shared with other customers', 'Shared with other customers', 'Your company only'] },
        { name: 'Server locations', cells: [`${sharedVpnCountries.en}. Switch any time`, `${sharedVpnCountries.en}. Each person chooses`, 'One location, agreed with you before setup'] },
        { name: 'Fixed outbound IP', cells: ['No', 'No', 'Yes'] },
        { name: 'Charged', cells: ['Per person per month', 'Per employee per month', 'Per private server per month'] },
        { name: 'Price', cells: [`From ${sharedPrice}`, `From ${sharedPrice}`, dedicatedPrice] },
        { name: 'Company name needed', cells: ['No', 'Yes', 'Yes'] },
      ],
    },
    steps: {
      title: 'From application to connection',
      intro: 'All three work the same way. We talk it through before any money changes hands, so you know first whether we can serve your location.',
      items: [
        { title: 'Apply', text: 'Tell us how many people need it and where they are.' },
        { title: 'We check and quote', text: 'We check the local rules, and quote if we can provide it.' },
        { title: 'Top up and connect', text: 'You top up once you are happy with the quote, and we set it up.' },
      ],
    },
    faq: {
      title: 'Still not sure?',
      items: [
        { q: 'What is the difference between the basic and dedicated VPN?', a: 'The basic VPN shares servers with other customers, is charged per person and has no fixed IP. The dedicated VPN gives your company its own server and fixed outbound IP, charged per server. If nobody has asked for your IP and sharing is fine, basic will do.' },
        { q: 'Does it work from mainland China?', a: 'Plainly: we do not promise cross-border connections from mainland China. If any of your team are there, tell us when you apply and do not assume it will work.' },
        { q: 'Can you set it up anywhere else?', a: 'Tell us where your team is. We check the local rules and confirm whether we can provide the service before going further.' },
      ],
    },
    cta: { title: 'Tell us about your setup', text: 'How many people, where they are, and whether you need a fixed IP. Send us those three answers, even if you are not sure which VPN fits.' },
  },
};

export const personalVpnPage: Pages = {
  zh: {
    title: '单独 VPN（个人）：一个人，一个账号',
    description: '自己一个人用的 VPN：买一个账号，不用填公司名，按月收费。先申请，确认你所在的地区能开，再充值开通。',
    lead: '就你一个人用，不想填公司资料，也用不着管什么席位？那买一个账号就够了。',
    audience: {
      title: '适合你吗',
      items: [
        { title: '只给自己开一个', text: '自由职业、在家办公，或者单纯想自己有个账号，都可以。' },
        { title: '没有公司，也不想填公司', text: '申请时写你的名字和邮箱就行。' },
        { title: '同事也要用？', text: '那按人数买更合适，每人一个账号，有人离职还能收回来。', href: link.team, more: '看基础 VPN（团队）' },
      ],
    },
    includes: { title: '买到的是什么', items: ['1 个账号，只给你一个人用', `你自己的一份配置，导入 VPN 应用就能连，支持 ${devices.zh}`, `4 个国家的服务器都能连，随时换：${sharedVpnCountries.zh}`, '服务器跟其他客户共用', '不含固定出口 IP。对方要你报固定 IP 的话，要选企业专属 VPN'] },
    steps: {
      title: '怎么开通',
      intro: applyNote.zh,
      items: [
        { title: '写上你在哪里', text: '名字、邮箱，还有你平时在哪个地区用。' },
        { title: '等我们确认', text: '我们看当地规定能不能提供。开不了会直接告诉你，这时候还没收过钱。' },
        { title: '充值', text: '充够要用的月份，费用按月从余额里扣。' },
        { title: '导入配置，连上', text: '我们把配置给你，导入 VPN 应用，打开开关就好。' },
      ],
    },
    pricing: { title: '价格', intro: `每人每月 ${sharedPrice} 起。${prepayment.zh}` },
    faq: {
      title: '常见问题',
      items: [
        { q: '能和朋友、同事合用一个账号吗？', a: '一个账号只给一个人用。两个人以上，请选基础 VPN（团队），按人数买。' },
        { q: '有固定 IP 吗？', a: '没有，出口是和其他客户共用的。' },
        { q: '我在中国大陆，能用吗？', a: '中国大陆跨境连接我们不承诺。你如果要在那边用，申请时写清楚，我们如实告诉你。' },
        { q: '能不能先用，月底再付？', a: '不能，要先充值再开通，也不做月结。' },
      ],
    },
    cta: { title: '给自己开一个', text: '写上名字、邮箱和所在地区，三行字就够我们开始确认了。' },
  },
  en: {
    title: 'Standalone VPN: One Person, One Account',
    description: 'A VPN account just for you. No company name needed, charged by the month. Apply first, and top up only after we confirm we can serve your location.',
    lead: 'It is only you, there is no company to register, and you have no wish to manage seats. Then one account is all you need.',
    audience: {
      title: 'Is this the right one?',
      items: [
        { title: 'You want one for yourself', text: 'Freelancing, working from home, or simply wanting an account of your own all count.' },
        { title: 'You have no company to name', text: 'Your own name and email are enough to apply.' },
        { title: 'Colleagues need it too?', text: 'Buying by headcount fits better: one account each, and you can take one back when someone leaves.', href: link.team, more: 'See the team VPN' },
      ],
    },
    includes: { title: 'What you get', items: ['1 account, for you alone', `Your own configuration to load into the VPN app on ${devices.en}`, `Servers in 4 countries, and you can switch any time: ${sharedVpnCountries.en}`, 'Servers shared with other customers', 'No fixed outbound IP. If someone needs one from you, choose the dedicated VPN'] },
    steps: {
      title: 'Getting set up',
      intro: applyNote.en,
      items: [
        { title: 'Tell us where you are', text: 'Your name, email and the region you will use it in.' },
        { title: 'Wait for our check', text: 'We look at the local rules. If we cannot provide it, we say so, and you have paid nothing.' },
        { title: 'Top up', text: 'Add enough for the months you want. The fee comes out of your balance each month.' },
        { title: 'Load it and connect', text: 'We send your configuration. Load it into the VPN app and switch it on.' },
      ],
    },
    pricing: { title: 'Pricing', intro: `From ${sharedPrice} per person per month. ${prepayment.en}` },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'Can I share the account with a friend or colleague?', a: 'One account is for one person. For two people or more, choose the basic team VPN and buy by headcount.' },
        { q: 'Does it come with a fixed IP?', a: 'No. The exit is shared with other customers.' },
        { q: 'I am in mainland China. Will it work?', a: 'We do not promise cross-border connections from mainland China. If that is where you will use it, say so when you apply and we will give you a straight answer.' },
        { q: 'Can I use it now and pay later?', a: 'No. You top up before we set it up, and there is no monthly invoicing.' },
      ],
    },
    cta: { title: 'Get one for yourself', text: 'Your name, email and region. Three lines are enough for us to start checking.' },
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
    includes: { title: '每个席位包含什么', items: ['1 个员工账号，只给这位员工用', `1 份员工自己的配置，支持 ${devices.zh}`, '员工离职后席位可以收回，再分给别人', `4 个国家的服务器，员工自己选、随时换：${sharedVpnCountries.zh}`, '服务器跟其他客户共用，不含固定出口 IP'] },
    steps: {
      title: '怎么开通',
      intro: '先确认能开、价格也没问题，再充值。',
      items: [
        { title: '报上公司和人数', text: '公司名、几个人用、员工分别在哪些地区。' },
        { title: '我们确认并报价', text: '员工在几个地区，我们就看几个地区的规定，再按人数报价。' },
        { title: '充值，准备账号', text: whenOpen('充值后开通套餐，席位马上就能分。', '充值后把员工名单给我们，我们按名单准备账号。') },
        { title: '员工开始用', text: whenOpen('管理员发邀请，员工接受后就能领到自己的配置。', '每位员工拿到自己的配置，导入 VPN 应用就能连。') },
      ],
    },
    manage: {
      title: '员工进出怎么管',
      intro: whenOpen('谁能用、谁该收回，管理员自己说了算，不用在群里到处转发配置文件。', '谁能用、谁该收回，你们定个管理员说了算。自助后台还没开放，现在有人入职或离职，管理员告诉我们，我们来处理。'),
      items: whenOpen([
        { title: '先有企业账号，再给席位', text: '员工要先有企业账号，还没有就告诉我们。有了账号，管理员就能分配席位或发邀请。待接受的邀请也占席位，发错了记得撤掉。' },
        { title: '员工自己领配置', text: '员工登录后点接受，拿到只属于自己的配置，扫码或复制导入 VPN 应用。' },
        { title: '离职一起收回', text: '停用员工账号，VPN 席位一起收回，席位可以给别人。' },
        { title: '续费', text: '套餐到期默认自动续费，可以关掉；余额不够会停用。' },
      ], [
        { title: '有人入职', text: '把名字和所在地区告诉我们。有空席位就直接分，没有就加一个。' },
        { title: '有人离职', text: '账号停用，VPN 席位一起收回，可以给别人。' },
        { title: '人还在，但不用 VPN 了', text: '单独撤销席位就好，不影响别的。' },
      ]),
    },
    demo: { title: '点一遍，看席位怎么收回', intro: whenOpen('不用注册，直接把邀请和收回席位的流程点一遍。不收钱，也不会提交任何信息，点错了也没事。', '邀请一位员工，再让对方离职，看看席位怎么空出来。这里不收钱，也不会提交任何信息，点错了也没事。') },
    pricing: { title: '价格', intro: `每个员工每月 ${sharedPrice} 起，几个人用就乘以几。${prepayment.zh}` },
    faq: {
      title: '常见问题',
      items: [
        { q: '员工离职了，账号怎么办？', a: whenOpen('管理员停用该员工的账号，VPN 席位会一起收回，可以再分给新同事。', '让管理员告诉我们，我们停用账号，VPN 席位一起收回，可以再分给新同事。') },
        { q: '两个员工能共用一个席位吗？', a: '不能，一个席位只对应一位员工。不过员工换了，席位可以收回来再分。' },
        { q: '有同事在中国大陆出差，能用吗？', a: '中国大陆跨境连接我们不承诺，请在申请里写明有谁会去、去多久，别默认能用。' },
        { q: '能按月底的人数结账吗？', a: '不能，要先充值，费用从余额里扣，不做月结。' },
      ],
    },
    cta: { title: '数一数几个人要用', text: '把人数和大家所在的地区写给我们，就可以开始报价了。' },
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
    includes: { title: 'What each seat includes', items: ['1 employee account, for that person only', `1 configuration of their own, for ${devices.en}`, 'The right to take the seat back and give it to someone else', `Servers in 4 countries, chosen by each employee and changed any time: ${sharedVpnCountries.en}`, 'Servers shared with other customers, without a fixed outbound IP'] },
    steps: {
      title: 'Getting set up',
      intro: 'You top up only after we confirm we can provide it and you are happy with the price.',
      items: [
        { title: 'Give us the headcount', text: 'Your company name, how many people need it, and the regions they work in.' },
        { title: 'We check and quote', text: 'We check the rules for every region your people are in, then quote by headcount.' },
        { title: 'Top up, and accounts are prepared', text: whenOpen('Once you top up and start the plan, seats are ready to assign.', 'After you top up, send us your staff list and we prepare the accounts from it.') },
        { title: 'Your people connect', text: whenOpen('Your admin sends invitations. Each person accepts and receives their own configuration.', 'Each person gets their own configuration to load into the VPN app.') },
      ],
    },
    manage: {
      title: 'When people join and leave',
      intro: whenOpen('Your admin decides who gets access and who loses it. No more passing config files around the group chat.', 'Your admin decides who gets access and who loses it. You cannot manage this online yourself yet, so when someone joins or leaves, your admin tells us and we take care of it.'),
      items: whenOpen([
        { title: 'Account first, then a seat', text: 'Each employee needs a business account, so tell us who is still missing one. Your admin then assigns a seat or sends an invitation. A pending invitation still holds a seat, so cancel any sent by mistake.' },
        { title: 'Staff collect their own setup', text: 'They sign in, accept, and scan or copy a configuration that is theirs alone into the VPN app.' },
        { title: 'When someone leaves', text: 'Deactivate their account and the VPN seat comes back with it, ready for someone else.' },
        { title: 'Renewal', text: 'The plan renews automatically unless you switch that off, and stops if your balance runs short.' },
      ], [
        { title: 'Someone joins', text: 'Tell us their name and region. We assign a free seat, or add one if there is none.' },
        { title: 'Someone leaves', text: 'Their account is deactivated and the VPN seat comes back with it, ready for someone else.' },
        { title: 'They stay, but no longer need it', text: 'The seat can be revoked on its own. Nothing else changes.' },
      ]),
    },
    demo: { title: 'Click through how a seat comes back', intro: whenOpen('No sign-up needed. Invite someone and take the seat back yourself. Nothing is charged and nothing you do is submitted.', 'Invite an employee, have them leave, and watch the seat become free. Nothing is charged and nothing you do here is submitted.') },
    pricing: { title: 'Pricing', intro: `From ${sharedPrice} per employee per month, multiplied by the number of people. ${prepayment.en}` },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'What happens to the account when someone leaves?', a: whenOpen('Your admin deactivates it. The VPN seat is taken back at the same time and can go to someone new.', 'Your admin tells us, and we deactivate it. The VPN seat is taken back at the same time and can go to someone new.') },
        { q: 'Can two employees share a seat?', a: 'No, a seat belongs to one employee. When people change, though, you can take it back and assign it again.' },
        { q: 'A colleague is travelling to mainland China. Will it work?', a: 'We do not promise cross-border connections from mainland China. Tell us in the application who is going and for how long, and do not assume it will work.' },
        { q: 'Can we be invoiced by headcount at the end of the month?', a: 'No. You top up first, and the fee comes out of your balance.' },
      ],
    },
    cta: { title: 'Count who needs it', text: 'Send us the number of people and where they are, and we can start on a quote.' },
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
    includes: { title: '一台独享服务器包含什么', items: [...dedicated.included.zh, '额外席位、流量或备用服务器单独询价'] },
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
        { q: `超过 ${dedicated.seats} 个人，或者流量不够怎么办？`, a: '席位和流量都可以加，单独报价。人数已经确定会超，申请时直接写实际人数。' },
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
    includes: { title: 'What one private server includes', items: [...dedicated.included.en, 'Extra seats, traffic or a standby server are quoted separately'] },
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
        { q: `What if we have more than ${dedicated.seats} people, or need more traffic?`, a: 'Both can be added and are quoted separately. If you already know you will need more, put the real number in your application.' },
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
        { title: '只是偶尔打个包？', text: `那按小时买更省，${priceFrom.cloudMac.zh}。`, href: link.cloudMac, more: '看云端 Mac' },
      ],
    },
    includes: { title: '包含什么', items: ['一台放在澳洲的实体 Mac', '租期里只给你一位客户用', '每月固定价，不用算小时数', 'Mac mini、iMac、MacBook Pro 三种可选，价格一样', '具体机型、配置和连接方式，提交后和你确认，合适再付款'] },
    compare: {
      title: '和云端 Mac 怎么选',
      intro: '一个像长租，一个像按小时租。看你一个月里有多少天真的在用。',
      columns: ['澳洲独立 Mac', '云端 Mac'],
      rows: [
        { name: '适合', cells: ['长期、每天开发和测试', '偶尔用，或集中用几天'] },
        { name: '怎么收费', cells: ['每月固定价', '按小时，用多少扣多少'] },
        { name: '价格', cells: [`${australianMac.monthly} / 月`, priceFrom.cloudMac.zh] },
        { name: '至少要买', cells: [auTerm.zh, `${macHours.min} 小时`] },
        { name: '机房', cells: ['澳洲', '新加坡、悉尼、美国'] },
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
        { title: 'Only packaging a build now and then?', text: `Buying hours costs less: ${priceFrom.cloudMac.en.replace('From', 'from')}.`, href: link.cloudMac, more: 'See cloud Macs' },
      ],
    },
    includes: { title: 'What is included', items: ['One physical Mac located in Australia', 'Yours alone for the whole rental', 'A fixed monthly price, with no hours to count', 'A choice of Mac mini, iMac or MacBook Pro, all at the same price', 'The exact model, configuration and way to connect, confirmed with you before you pay'] },
    compare: {
      title: 'This or a cloud Mac?',
      intro: 'One is a long lease, the other is rented by the hour. Think about how many days a month you would really use it.',
      columns: ['Dedicated Mac', 'Cloud Mac'],
      rows: [
        { name: 'Best for', cells: ['Daily development and testing over months', 'Occasional use, or a few busy days'] },
        { name: 'Charged', cells: ['Fixed price per month', 'By the hour, as you use it'] },
        { name: 'Price', cells: [`${australianMac.monthly} per month`, priceFrom.cloudMac.en] },
        { name: 'Smallest purchase', cells: [auTerm.en, `${macHours.min} hours`] },
        { name: 'Location', cells: ['Australia', 'Singapore, Sydney or the United States'] },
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
