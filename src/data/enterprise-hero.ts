import type { Locale } from '../config/site';
import { whenOpen } from './apply';
import { whenGuestCheckout } from './guest-purchase';
import type { OfferId } from './offers';

/**
 * The first screen of each enterprise page, written for the owner of a company: what it saves, how soon it works,
 * who runs it and who to ask. Prices are not repeated here. Everything said here has to be true today.
 */
type Facts = { saves: string; ready: string; runs: string; help?: string };
export type HeroCopy = { h1: string; lead: string; facts: Facts; /** The same facts on phones, one short line each. */ brief?: Omit<Facts, 'help'> };
export const factNames: Record<Locale, Record<keyof HeroCopy['facts'], string>> = {
  zh: { saves: '省什么事', ready: '多久能用', runs: '谁来管', help: '出问题找谁' },
  en: { saves: 'What it saves you', ready: 'How soon', runs: 'Who runs it', help: 'Who to ask' },
};

export const heroes: Record<OfferId | 'vpn' | 'overview', Record<Locale, HeroCopy>> = {
  overview: {
    zh: {
      h1: '公司用的 VPN、AI 和 Mac，一处开通',
      lead: '不用自己买机器，也不用让员工各自去开账号。挑一项，看价格。',
      facts: {
        saves: 'VPN 和 AI 会员都从公司余额里扣，员工不用自己垫钱再报销。',
        ready: whenGuestCheckout('共享 VPN 和代付订阅可在线购买。企业 AI 会员在客户后台自助开通。', '共享 VPN 和 AI 会员注册、充值后自己开通。其他几项先和我们确认，再付款。'),
        runs: '你指定管理员，在后台给员工分席位、收回席位。',
      },
      brief: { saves: 'VPN 和 AI 从公司余额扣，员工不用垫钱', ready: '共享 VPN 和 AI 自己开通，其他先确认再付款', runs: '你指定管理员，在后台分席位、收席位' },
    },
    en: {
      h1: 'VPN, AI and Macs for your company, in one place',
      lead: 'No machines to buy, and no staff opening accounts on their own. Pick one to see the price.',
      facts: {
        saves: 'VPN and AI membership are paid from one company balance, so nobody pays first and claims it back.',
        ready: whenGuestCheckout('Buy shared VPN or subscription payment online. Start Business AI membership in the client portal.', 'Shared VPN and AI membership: sign up, top up and start them yourself. For the rest, we confirm with you before you pay.'),
        runs: 'You choose the admin, who gives out seats and takes them back online.',
      },
      brief: { saves: 'VPN and AI come off the company balance, not your staff', ready: 'Start shared VPN and AI yourself. We confirm the rest first', runs: 'Your admin gives out seats and takes them back' },
    },
  },
  'vpn': {
    zh: {
      h1: '企业 VPN：员工一人一个账号',
      lead: 'VPN 是一条加密的上网线路。几个人用就买几个账号，有人离职就收回来。',
      facts: {
        saves: '谁有账号一眼看清，不用在群里传来传去。',
        ready: whenGuestCheckout('共享 VPN 可在线付款并通过邮箱领取。专属 VPN 先确认地区。', '共享 VPN 注册、充值，点“开通”马上能用。专属 VPN 先联系客服。'),
        runs: '你指定的管理员，在后台加人、收回。',
      },
    },
    en: {
      h1: 'Business VPN: an account for each person',
      lead: 'A VPN is an encrypted route to the internet. Buy one account per person, and take it back when someone leaves.',
      facts: {
        saves: 'You see who has access, with no setup files passed around in chats.',
        ready: whenGuestCheckout('Buy shared VPN online and claim it by email. Confirm a location first for dedicated VPN.', 'Shared VPN: sign up, top up, open it, and it works right away. For the dedicated one, contact us first.'),
        runs: 'The admin you choose adds and removes people online.',
      },
    },
  },
  'basic-vpn': {
    zh: {
      h1: '个人 VPN：一个人，一个账号',
      lead: '只有你自己用，不用填公司名。只连一个国家，选轻量版更省。',
      facts: whenGuestCheckout({ saves: '不用填公司资料，也不用管席位。', ready: '在线付款后，通过下单邮箱领取配置。', runs: '用下单邮箱再次查看配置。' }, { saves: '不用填公司资料，也不用管席位。', ready: '注册、充值，点“开通”，马上能用。', runs: '你自己，登录后台就能管。' }),
      brief: whenGuestCheckout({ saves: '不用填公司资料', ready: '在线付款，邮箱领取', runs: '用下单邮箱再次查看' }, { saves: '不用填公司资料', ready: '注册、充值，点“开通”，马上能用', runs: '你自己在后台管' }),
    },
    en: {
      h1: 'Personal VPN: one person, one account',
      lead: 'Just for you, with no company name needed. If you only use one country, Light costs less.',
      facts: whenGuestCheckout({ saves: 'No company details to fill in and no seats to manage.', ready: 'Pay online and claim the configurations by email.', runs: 'Open the configurations again with your order email.' }, { saves: 'No company details to fill in and no seats to manage.', ready: 'Sign up, top up and open it. It works right away.', runs: 'You do, from your own client portal.' }),
      brief: whenGuestCheckout({ saves: 'No company details to fill in', ready: 'Pay online and claim by email', runs: 'Open them again with your order email' }, { saves: 'No company details to fill in', ready: 'Sign up, top up, open it, and it works', runs: 'You run it from your own portal' }),
    },
  },
  'team-vpn': {
    zh: {
      h1: '团队 VPN：员工一人一个账号',
      lead: '几个人用就买几个席位，一个席位给一位员工。有人离职，收回来给下一位。',
      facts: whenGuestCheckout({ saves: '按人数购买，每席有自己的一组配置。', ready: '在线付款后，通过下单邮箱领取配置。', runs: '你指定的管理员，在后台加人、收回。' }, { saves: '不用在群里转发配置文件，员工登录后自己领。', ready: '注册、充值，点“开通”，马上能用。', runs: '你指定的管理员，在后台加人、收回。' }),
    },
    en: {
      h1: 'Team VPN: one account per employee',
      lead: 'Buy one seat for each person. When someone leaves, take the seat back and give it to the next.',
      facts: whenGuestCheckout({ saves: 'Buy by headcount. Each seat has its own set of configurations.', ready: 'Pay online and claim the configurations by email.', runs: 'The admin you choose adds and removes people online.' }, { saves: 'No setup files passed around in chats. Staff sign in and collect their own.', ready: 'Sign up, top up and open it. It works right away.', runs: 'The admin you choose adds and removes people online.' }),
    },
  },
  'dedicated-vpn': {
    zh: {
      h1: '企业专属 VPN：公司独用，地址固定',
      lead: '客户要你们报一个固定 IP（公司上网的“门牌号”）才放行？员工在哪里连，对外都是这一个地址。',
      facts: {
        saves: '地址只要报给客户一次，员工来来去去都不用改。',
        ready: '先联系客服，确认服务器地区和报价后再付款。',
        runs: '服务器由我们开好，哪些员工能用由你们定。',
      },
    },
    en: {
      h1: 'Dedicated VPN: your own server, one fixed address',
      lead: 'Has a client asked for a fixed IP, the street address your company goes online from? Wherever staff connect, they all go out from this one.',
      facts: {
        saves: 'Give your client the address once. It stays the same when staff come and go.',
        ready: 'Contact us first. You pay after we confirm the location and the quote.',
        runs: 'We set up the server, and you decide who can use it.',
      },
    },
  },
  'cloud-mac': {
    zh: {
      h1: '云端 Mac：不用买 Mac，也能做 iPhone App',
      lead: '短租一台真正的苹果电脑，开发同事远程连上，就能写代码、测试、打包。',
      facts: {
        saves: '偶尔发一版，不用专门买一台 Mac。没用完的时间留着下次用。',
        ready: whenOpen('买好时间就能开机，机器准备好就能连。', '先提交申请，不收钱。确认有机器、谈好总价，再付款开通。'),
        runs: '机器由我们准备，哪些人能用由你们定。',
      },
      brief: { saves: '不用专门买 Mac，没用完的时间留着下次用', ready: whenOpen('买好时间就能开机，准备好就能连', '申请不收钱，确认有机器再付款'), runs: '机器我们准备，谁能用你们定' },
    },
    en: {
      h1: 'Cloud Mac: build iPhone apps without buying a Mac',
      lead: 'Rent a real Apple computer for as long as you need it. Your developers connect remotely to write code, test and package the app.',
      facts: {
        saves: 'No Mac to buy for the odd release. Unused time stays for next time.',
        ready: whenOpen('Buy time, start the Mac, and connect once it is ready.', 'Apply first, free of charge. You pay after we confirm a Mac is available and agree the total.'),
        runs: 'We prepare the machine, and you decide who can use it.',
      },
      brief: { saves: 'No Mac to buy, and unused time stays for next time', ready: whenOpen('Buy time, start it, and connect once it is ready', 'Applying is free. Pay once we confirm a Mac'), runs: 'We prepare the Mac, you decide who uses it' },
    },
  },
  'dedicated-mac': {
    zh: {
      h1: '澳洲独立 Mac：按月租，只给你用',
      lead: '天天要用 Mac 开发的团队，每月一个固定价，开多久都不用算。',
      facts: { saves: '不用一次花钱买机器，也不用盯着小时数。', ready: '先提交申请，不收钱。机型和用途确认好，再预付开通。', runs: '机器放在澳洲，由我们准备，你们远程用。' },
    },
    en: {
      h1: 'Dedicated Mac in Australia, yours by the month',
      lead: 'For teams that develop on a Mac every day: one fixed monthly price, however long it runs.',
      facts: { saves: 'No machine to buy up front and no hours to watch.', ready: 'Apply first, free of charge. You prepay after we agree the model and what it is for.', runs: 'The Mac is in Australia. We prepare it, and you use it remotely.' },
    },
  },
  'ai-membership': {
    zh: {
      h1: '企业 AI 会员：给员工开通 AI，花多少你定',
      lead: '一人一个席位，每月有固定积分（就是用量额度）。谁用了多少看得见，聊了什么看不到。',
      facts: { saves: '员工不用各自买 AI 再报销，几家的模型登录一次都能用。', ready: '注册、充值后，在后台自己开通。', runs: '你指定的管理员分席位、设每月上限，随时收回。' },
    },
    en: {
      h1: 'AI membership: AI for your staff, at a cost you set',
      lead: 'One seat each, with fixed monthly credits, which are a usage allowance. You see how much each person uses, not what they say.',
      facts: { saves: 'Nobody buys AI alone and claims it back. One sign-in covers models from several makers.', ready: 'Sign up, top up and start it yourself online.', runs: 'The admin you choose gives out seats, sets monthly limits and takes seats back.' },
    },
  },
  'ai-setup': {
    zh: {
      h1: '协助开通 Claude / Codex 账号',
      lead: '注册、付款设置、安装，我们陪你一步步做，直到跑通第一个任务。账号是你自己的。',
      facts: { saves: '不用对着英文页面自己猜，也不用自己研究怎么安装。', ready: '先加微信。确认你所在的地方能办，再付款。', runs: '你自己。账号用你的邮箱注册，密码你自己保管。', help: '客服 Amelia 的微信，或者写信到 hello@metatreelab.ai。' },
    },
    en: {
      h1: 'Claude and Codex Account Setup',
      lead: 'We guide you through sign-up, payment and installation until your first task runs. The account is yours.',
      facts: { saves: 'No guessing which plan to pick or how to install it.', ready: 'Contact us first. You pay after we confirm it can be done where you are.', runs: 'You do. It is registered with your email, and you keep the password.', help: 'Amelia on WeChat, or hello@metatreelab.ai.' },
    },
  },
};
export const helpLine: Record<Locale, string> = { zh: '写信到 hello@metatreelab.ai，或者在网站上留言。', en: 'Email hello@metatreelab.ai or leave us a message on this site.' };
