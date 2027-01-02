import type { Locale } from '../config/site';
import { aiSetupPrice, aiTopUpPrice, proxyPay } from './enterprise';
import { whenGuestCheckout } from './guest-purchase';
import type { PageCopy } from './enterprise-pages';

/** The makers' own lists of supported places. Opened and checked 2026-12-29. */
export const supportedPlaces = {
  claude: 'https://www.anthropic.com/legal/supported-regions',
  openai: 'https://help.openai.com/en/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories',
};

/** Owner, 2026-12-30: shown next to the price. Applying again is free every time; free covers our service fee only, not the subscription or the top-up charge. Keep the exceptions with it: Australian consumer law does not allow a flat "no refunds". */
export const setupRefund: Record<Locale, string> = {
  zh: '官方身份验证没通过，我们免费帮你重新申请一个新的，每次都不再收服务费。已付的服务费不退；我们还没开始服务你就取消，或法律规定要退的，照退。',
  en: 'If you do not pass the official identity check, we help you apply again for a new account for free, every time, with no further service fee. The service fee you already paid is not refunded, unless you cancel before we start or the law requires a refund.',
};

/** Shown next to the price and under what is included. */
export const setupTopUp: Record<Locale, string> = {
  zh: `官方订阅费可自行支付。需要单次人工代充值时，服务费为 ${aiTopUpPrice}。`,
  en: `You can pay the provider directly. An individual manual subscription top-up has a service fee of ${aiTopUpPrice}.`,
};

/** The same service every month, bought in the portal. There our fee is already in the price; a single top-up adds it on top. */
export const setupMonthly: Record<Locale, { text: string; link: string }> = {
  zh: { text: `想每个月都由我们付，可以按月买「代付订阅」：每月 US$${proxyPay.fromUsd} 起，US$${proxyPay.feeUsd} 服务费已经包含在里面，购买代付订阅无需再付本页的协助开通费。`, link: '看代付订阅的档位' },
  en: { text: `If you want us to pay every month, choose a monthly subscription payment instead: from US$${proxyPay.fromUsd} a month, with our US$${proxyPay.feeUsd} fee included. You do not need to pay this separate setup fee as well.`, link: 'See the monthly tiers' },
};

export const aiSetupPage: Record<Locale, PageCopy> = {
  zh: {
    title: '协助开通 Claude / Codex 账号',
    description: '用你自己的邮箱注册 Claude 或 ChatGPT 账号，我们一步步带着选套餐、设置付款、安装 Claude Code 或 Codex，直到跑通第一个任务。一次性服务费，按账号收。',
    lead: '注册页是英文，套餐有好几种，装完还不知道第一句话该说什么？我们陪你从注册一路走到跑通第一个任务，账号从头到尾都是你自己的。',
    audience: {
      title: '适合谁',
      items: [
        { title: '第一次用 Claude 或 Codex', text: '注册、选套餐、安装，每一步都有人带着，不用自己对着英文页面猜。' },
        { title: '不太会用命令行', text: '安装和登录我们陪你做完，装好后当场跑一个任务，确认真的能用。' },
        { title: '想给同事也开好', text: '每人用自己的邮箱开自己的账号，按账号收费。' },
      ],
    },
    includes: {
      title: '包含什么',
      items: [
        '按你的用途和用量，帮你选合适的套餐',
        '带你在官方页面设置付款，订阅费自己付或让我们代充值都行',
        '在你的电脑上装好 Claude Code 或 Codex',
        '登录账号，跑通第一个任务',
      ],
    },
    prepare: {
      title: '你要准备什么',
      items: [
        '一个你自己的邮箱，用来注册账号',
        '能收验证码的手机',
        '你本人的有效证件，官方要求验证身份时由你自己完成',
        '付订阅费的银行卡；没有合适的卡，可以让我们代充值',
        '一台要安装的电脑',
      ],
    },
    steps: {
      title: '怎么开始',
      intro: '加上微信，剩下的按顺序来就行。',
      items: [
        { title: '扫码联系客服', text: '说一声想开 Claude 还是 Codex、人在哪个国家或地区、用什么电脑。' },
        { title: '确认能办再付款', text: `我们先核对你所在的地方在不在官方支持的名单里。能办，再付服务费：每个账号 ${aiSetupPrice}。服务费付的是我们协助你开通的工作。能不能通过身份验证，由 Claude 或 OpenAI 决定。${setupRefund.zh}` },
        { title: '你来注册，我们带着', text: '用你的邮箱注册。需要验证身份时，由你本人用自己的证件完成。' },
        { title: '装好，跑通第一个任务', text: '选好套餐，订阅费自己付或让我们代充值，再安装、登录，一起做完第一个任务。' },
      ],
    },
    faq: {
      title: '常见问题',
      items: [
        { q: '服务费里包含 Claude 或 ChatGPT 的订阅费吗？', a: '不包含。订阅费是 Anthropic 或 OpenAI 收的，你可以自己付，也可以让我们代充值。' },
        whenGuestCheckout({ q: '可以帮我代充值吗？怎么收费？', a: `可以。每次充值，在官方订阅费之外多收 ${aiTopUpPrice}。你自己付订阅费的话，我们不额外收钱。每个月都要我们付，可以在线购买「代付订阅」：每月 US$${proxyPay.fromUsd} 起，US$${proxyPay.feeUsd} 服务费已经包含在里面。` }, { q: '可以帮我代充值吗？怎么收费？', a: `可以。每次充值，在官方订阅费之外多收 ${aiTopUpPrice}。你自己付订阅费的话，我们不额外收钱。每个月都要我们付，在企业门户买「代付订阅」更省事：每月 US$${proxyPay.fromUsd} 起，US$${proxyPay.feeUsd} 服务费已经包含在里面。` }),
        { q: '账号是谁的？', a: '是你的。用你的邮箱注册，密码你自己保管，我们不需要知道。' },
        { q: '身份验证能帮我做吗？', a: '不能。验证要由你本人用自己的证件完成，我们只告诉你每一步要做什么。能不能通过由官方决定。' },
        { q: '身份验证没通过，重新申请要再付钱吗？服务费退吗？', a: `${setupRefund.zh}官方订阅费仍由官方收取。重新申请也由你本人完成，用你自己的真实资料和证件。能不能通过，由 Claude 或 OpenAI 决定。` },
        { q: '我所在的地方不在支持名单里，能办吗？', a: '办不了，我们也不会收你的钱。名单会变，以两家官方页面为准。' },
        { q: '开好以后，账号会不会出问题？', a: '账号能不能一直用，由官方按它们的规则决定，我们没法替它们打包票。按官方规则使用、只给自己用，是最稳妥的做法。' },
      ],
    },
    cta: { title: '想开哪一个，直接来问', text: '扫码加客服微信，告诉我们你在哪里、想用来做什么。' },
  },
  en: {
    title: 'Claude and Codex Account Setup',
    description: 'Sign up for Claude or ChatGPT with your own email while we guide you through the plan, payment, and installing Claude Code or Codex, until your first task runs. One-off service fee per account.',
    lead: 'Not sure which plan to pick, or what to do once it is installed? We guide you from sign-up to your first finished task. The account is yours from start to finish.',
    audience: {
      title: 'Who it is for',
      items: [
        { title: 'New to Claude or Codex', text: 'Someone is with you for sign-up, choosing a plan and installing, so there is no guesswork.' },
        { title: 'Not at home in a terminal', text: 'We go through the installation and sign-in with you, then run a task to make sure it works.' },
        { title: 'Setting up colleagues too', text: 'Each person opens their own account with their own email. The fee is per account.' },
      ],
    },
    includes: {
      title: 'What is included',
      items: [
        'Help choosing a plan that suits your work and how much you will use it',
        'Guidance while you set up payment on the official page. Pay the subscription yourself, or have us pay it for you',
        'Claude Code or Codex installed on your computer',
        'Signing in and running your first task',
      ],
    },
    prepare: {
      title: 'What you need',
      items: [
        'Your own email address to sign up with',
        'A phone that can receive verification codes',
        'Your own valid ID, in case the provider asks you to verify your identity',
        'A bank card to pay for the subscription. If you do not have a suitable one, we can pay it for you',
        'The computer you want it installed on',
      ],
    },
    steps: {
      title: 'How to start',
      intro: 'Get in touch, and we take it from there step by step.',
      items: [
        { title: 'Contact us', text: 'Scan the WeChat code or send an email. Tell us whether you want Claude or Codex, which country or region you are in, and what computer you use.' },
        { title: 'Pay once we know it can be done', text: `We first check that your location is on the official list. If it is, you pay the service fee: ${aiSetupPrice} per account. The fee pays for our work in helping you set up. Claude or OpenAI decides whether you pass the identity check. ${setupRefund.en}` },
        { title: 'You sign up, we guide you', text: 'You register with your own email. If your identity has to be verified, you do that yourself with your own ID.' },
        { title: 'Install and run your first task', text: 'Choose a plan and pay the subscription yourself or have us pay it. Then we install, sign in and finish a first task together.' },
      ],
    },
    faq: {
      title: 'Questions people ask',
      items: [
        { q: 'Does the fee include the Claude or ChatGPT subscription?', a: 'No. Anthropic or OpenAI charges for the subscription. You can pay it yourself or have us pay it for you.' },
        whenGuestCheckout({ q: 'Can you pay the subscription for me? What does it cost?', a: `Yes. Each time we pay it, we charge ${aiTopUpPrice} on top of the official subscription. If you pay the subscription yourself, we charge nothing extra. If you want us to pay every month, buy a monthly subscription payment online: from US$${proxyPay.fromUsd} a month, with our US$${proxyPay.feeUsd} fee already included.` }, { q: 'Can you pay the subscription for me? What does it cost?', a: `Yes. Each time we pay it, we charge ${aiTopUpPrice} on top of the official subscription. If you pay the subscription yourself, we charge nothing extra. If you want us to pay every month, buy a monthly subscription payment in the business portal: from US$${proxyPay.fromUsd} a month, with our US$${proxyPay.feeUsd} fee already included.` }),
        { q: 'Who owns the account?', a: 'You do. It is registered with your email, and you keep the password. We do not need to know it.' },
        { q: 'Can you do the identity check for me?', a: 'No. You have to complete it yourself with your own ID. We only explain each step. Whether it is approved is up to the provider.' },
        { q: 'If I do not pass the identity check, do I pay to apply again? Is the fee refunded?', a: `${setupRefund.en} Any official subscription is still payable to the provider. You also complete the new application yourself, with your own real details and ID. Claude or OpenAI decides whether you pass.` },
        { q: 'My location is not on the list. Can you still help?', a: 'No, and we will not charge you. The lists change, so the two official pages are what counts.' },
        { q: 'Could something happen to the account later?', a: 'The provider decides that under its own rules, and we cannot promise anything on its behalf. The safest approach is to follow those rules and keep the account to yourself.' },
      ],
    },
    cta: { title: 'Tell us which one you want', text: 'Add us on WeChat or send an email, and say where you are and what you want to use it for.' },
  },
};
