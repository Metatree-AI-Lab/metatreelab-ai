import type { Locale } from '../config/site';
import { applyNote, whenOpen } from './apply';
// Prices and rules come from enterprise.ts. No numbers are written out here.
import { auTerm, australianMac, dedicatedPrice, enterpriseServices, macDiscounts, macDiskGb, macHours, macTraffic, macTrafficRule, macUnusedRule, prepayment, sharedPrice } from './enterprise';

type Item = { title: string; text: string };
export type PageCopy = {
  title: string;
  description: string;
  lead: string;
  audience: { title: string; items: Item[] };
  compare?: { title: string; intro: string; columns: string[]; rows: { name: string; cells: string[] }[] };
  steps: { title: string; intro: string; items: Item[] };
  manage: { title: string; intro: string; items: Item[] };
  demo: { title: string; intro: string };
  pricing: { title: string; intro: string };
  faq: { title: string; items: { q: string; a: string }[] };
  cta: { title: string; text: string };
};

const dedicated = enterpriseServices[1];

export const vpnPage: Record<Locale, PageCopy> = {
  zh: {
    title: '企业 VPN：团队账号与固定出口 IP',
    description: '给团队或个人开 VPN：员工每人一个账号，离职时一起收回；需要固定 IP 白名单，可以选企业专属 VPN。先申请，我们确认地区规定和报价后再开通。',
    lead: '新同事等着连网络，离职同事的账号还没人收，客户又要你报一个固定 IP，这些事挤在一起确实头大。我们提供个人、团队和企业专属三种 VPN，账号一人一个，按你的实际需要挑就好。',
    audience: {
      title: '哪一种适合你',
      items: [
        { title: '自己一个人用', text: '选单独 VPN（个人）。一个人一个账号，不用填公司名，和其他客户共用服务器。' },
        { title: '团队每人都要用', text: '选基础 VPN（团队）。按员工人数买席位（一个席位就是一个员工的使用名额），每人一个账号。' },
        { title: '对方要求固定 IP', text: '客户系统或代码仓库要做固定 IP 白名单（说白了，对方只放行这个地址，别的地址进不来），选企业专属 VPN。' },
        { title: '想要公司独用的服务器', text: '企业专属 VPN 的服务器和固定出口 IPv4 只给你们一家公司用，不跟别人合住。' },
      ],
    },
    compare: {
      title: '三种 VPN 放在一起看',
      intro: '差别主要在两件事上：服务器是不是只给你们用，以及有没有固定出口 IP。可以理解成合租和整租的区别。',
      columns: ['单独 VPN（个人）', '基础 VPN（团队）', '企业专属 VPN'],
      rows: [
        { name: '适合谁', cells: ['个人', '按人数开账号的团队', '需要固定 IP 或独用服务器的公司'] },
        { name: '账号', cells: ['一个人一个账号', '每个员工一个账号', '每个员工一个具名账号'] },
        { name: '服务器和区域出口', cells: ['和其他客户共用', '和其他客户共用', '只给一家公司用'] },
        { name: '固定出口 IP', cells: ['没有', '没有', '有'] },
        { name: '怎么算钱', cells: ['按人按月', '按人按月', '按网关（给你们单独开的那个出入口）按月'] },
        { name: '价格', cells: [`${sharedPrice} / 人 / 月起`, `${sharedPrice} / 人 / 月起`, `${dedicatedPrice} / 网关 / 月`] },
        { name: '要填公司名吗', cells: ['不用', '要', '要'] },
      ],
    },
    steps: {
      title: '怎么开通',
      intro: '先聊清楚再付钱，不用担心充了值才发现你们那边开不了。',
      items: [
        { title: '在网站提交申请', text: '告诉我们公司、人数和员工所在地区。个人申请不用填公司名。' },
        { title: '我们确认并报价', text: '确认当地规定、网关地区和报价。' },
        { title: '充值，我们来开通', text: prepayment.zh },
        { title: '员工开始用', text: whenOpen('团队和企业由管理员发邀请，员工接受后就能领到自己的配置。', '开通后每个人拿到自己的配置，导入 VPN 应用就行。') },
      ],
    },
    manage: {
      title: '管理员怎么管员工',
      intro: whenOpen('谁能用、谁该收回，管理员自己说了算，不用在群里到处转发配置文件。', '谁能用、谁该收回，你们定个管理员说了算。自助后台还没开放，现在有人入职或离职，管理员告诉我们，我们来处理。'),
      items: whenOpen([
        { title: '先有企业账号，再给席位', text: '员工要先有企业账号，还没有就告诉我们。有了账号，管理员就能分配席位或发邀请。待接受的邀请也占席位，发错了记得撤掉。' },
        { title: '员工自己领配置', text: '员工登录后点接受，拿到只属于自己的配置，扫码或复制导入 VPN 应用，支持 iPhone、iPad、Android、Mac 和 Windows。' },
        { title: '离职一起收回', text: '停用员工账号，VPN 席位一起收回，席位可以给别人。' },
        { title: '只收 VPN 也行', text: '人还在公司、只是不再需要 VPN，单独撤销席位就好。' },
        { title: '续费和用量', text: '团队和专属套餐到期默认自动续费，可以关掉；余额不够会停用。企业专属 VPN 还能看当月用了多少流量。' },
      ], [
        { title: '先把名单给我们', text: '写清楚谁要用、人在哪个地区，我们按名单准备账号和席位。' },
        { title: '每人一份配置', text: '配置只属于员工自己，导入 VPN 应用就能连，支持 iPhone、iPad、Android、Mac 和 Windows。' },
        { title: '离职一起收回', text: '员工账号停用，VPN 席位一起收回，席位可以给别人。' },
        { title: '只收 VPN 也行', text: '人还在公司、只是不再需要 VPN，单独撤销席位就好。' },
      ]),
    },
    demo: {
      title: '先点一遍看看',
      intro: whenOpen('不用注册，直接把开通和管理员工的流程点一遍。不收钱，也不会提交任何信息，点错了也没事。', '点一遍就明白席位怎么算、有人离职怎么收回。这里不收钱，也不会提交任何信息，点错了也没事。自助后台还没开放，想用就提交申请，我们联系你确认并开通。'),
    },
    pricing: {
      title: '价格',
      intro: `个人和团队 VPN 按人按月，${sharedPrice} / 人 / 月起。企业专属 VPN 按网关按月，${dedicatedPrice}，包含${dedicated.included.zh.join('；')}。额外席位和流量单独询价。${prepayment.zh}`,
    },
    faq: {
      title: '常见问题',
      items: [
        { q: '基础 VPN 和企业专属 VPN 差在哪？', a: '基础 VPN 和其他客户共用服务器和区域出口，按人按月，没有固定出口 IP。企业专属 VPN 的服务器和固定出口 IPv4 只给你们公司用，按网关按月。不需要白名单、也不在意共用的话，基础版就够了。' },
        { q: '固定出口 IP 有什么用？', a: '你的团队连上专属 VPN 后，对外都从同一个地址出去。客户系统或代码仓库可以只放行这个地址，也就是固定 IP 白名单。基础和单独 VPN 没有这个功能。' },
        { q: '员工离职了怎么办？', a: whenOpen('管理员停用该员工的账号，VPN 席位会一起收回，可以再分给新同事。', '让管理员告诉我们，我们停用账号，VPN 席位一起收回，可以再分给新同事。') },
        { q: '中国大陆能用吗？', a: '直说：中国大陆跨境连接我们不承诺。如果团队里有人在那边，申请时请写明，别默认能用。' },
        { q: '其他地区都能开吗？', a: '先告诉我们团队在哪里，我们按当地规定确认能不能提供，确认之后再谈开通。' },
        { q: '能不能先用着，月底再付？', a: `不能。${prepayment.zh}` },
        { q: '个人能不能买？', a: `可以，选单独 VPN（个人），不用填公司名，${sharedPrice} / 人 / 月起。它和基础 VPN 一样是共用服务器，没有固定出口 IP。` },
        { q: '专属套餐的账号或流量不够怎么办？', a: `套餐包含的内容是：${dedicated.included.zh.join('；')}。超出部分的席位和流量单独询价。` },
      ],
    },
    cta: {
      title: '说说你们的情况',
      text: '几个人用、人在哪里、要不要固定 IP，先把这三件事写给我们，就能往下聊了。',
    },
  },
  en: {
    title: 'Business VPN for Teams, with a Fixed IP Option',
    description: 'VPN accounts for individuals and teams, with seats you can take back when staff leave. Choose a dedicated VPN if a client needs a fixed IP to allowlist.',
    lead: 'A new starter needs access, a former colleague still has it, and a client has just asked for your IP address. We offer individual, team and dedicated VPNs with one account per person, so you can pick the one that matches the job.',
    audience: {
      title: 'Which one is for you',
      items: [
        { title: 'Just you', text: 'Take the standalone VPN for individuals. One person, one account, no company name needed, on servers shared with other customers.' },
        { title: 'Everyone on the team', text: 'Take the basic team VPN. You buy a seat (one employee’s place) for each person, and each gets their own account.' },
        { title: 'Someone needs a fixed IP', text: 'If a client system or code repository uses an IP allowlist (it only lets known addresses in), you need the dedicated VPN.' },
        { title: 'You want it to yourselves', text: 'With the dedicated VPN, the server and fixed outbound IPv4 address serve your company only.' },
      ],
    },
    compare: {
      title: 'The three VPNs side by side',
      intro: 'It mostly comes down to whether the server is yours alone and whether you get a fixed outbound IP. Think share house versus your own place.',
      columns: ['Standalone (individual)', 'Basic (team)', 'Dedicated'],
      rows: [
        { name: 'Who it suits', cells: ['One person', 'Teams buying seats by headcount', 'Companies needing a fixed IP or their own server'] },
        { name: 'Accounts', cells: ['One personal account', 'One per employee', 'One named account per employee'] },
        { name: 'Server and regional exit', cells: ['Shared with other customers', 'Shared with other customers', 'Your company only'] },
        { name: 'Fixed outbound IP', cells: ['No', 'No', 'Yes'] },
        { name: 'Charged', cells: ['Per person, monthly', 'Per person, monthly', 'Per gateway (your own entry and exit point), monthly'] },
        { name: 'Price', cells: [`From ${sharedPrice} per person per month`, `From ${sharedPrice} per person per month`, `${dedicatedPrice} per gateway per month`] },
        { name: 'Company name needed', cells: ['No', 'Yes', 'Yes'] },
      ],
    },
    steps: {
      title: 'Getting set up',
      intro: 'We talk it through before any money changes hands, so you know whether we can serve your location first.',
      items: [
        { title: 'Apply on this site', text: 'Tell us your company, headcount and where your people are. Individuals can leave out the company name.' },
        { title: 'We check and quote', text: 'We confirm the local rules, the gateway region and your price.' },
        { title: 'Top up, and we set it up', text: prepayment.en },
        { title: 'Your people connect', text: whenOpen('For teams and companies, the admin sends invitations. Each person accepts and receives their own setup.', 'Once it is ready, each person gets their own configuration to load into the VPN app.') },
      ],
    },
    manage: {
      title: 'Looking after your team',
      intro: whenOpen('Your admin decides who gets access and who loses it. No more passing config files around the group chat.', 'Your admin decides who gets access and who loses it. You cannot manage this online yourself yet, so when someone joins or leaves, your admin tells us and we take care of it.'),
      items: whenOpen([
        { title: 'Account first, then a seat', text: 'Each employee needs a business account, so tell us who is still missing one. Your admin then assigns a seat or sends an invitation. A pending invitation still holds a seat, so cancel any sent by mistake.' },
        { title: 'Staff collect their own setup', text: 'They sign in, accept, and get a configuration that is theirs alone. They scan or copy it into the VPN app on iPhone, iPad, Android, Mac or Windows.' },
        { title: 'When someone leaves', text: 'Deactivate their account and the VPN seat comes back with it, ready for someone else.' },
        { title: 'Or remove just the VPN', text: 'If they are staying but no longer need the VPN, revoke the seat on its own.' },
        { title: 'Renewal and usage', text: 'Team and dedicated plans renew automatically unless you switch that off, and stop if your balance runs short. A dedicated VPN also shows this month’s traffic.' },
      ], [
        { title: 'Send us your list', text: 'Tell us who needs access and where they are. We prepare the accounts and seats from that list.' },
        { title: 'One configuration each', text: 'It belongs to that person alone and loads into the VPN app on iPhone, iPad, Android, Mac or Windows.' },
        { title: 'When someone leaves', text: 'Their account is deactivated and the VPN seat comes back with it, ready for someone else.' },
        { title: 'Or remove just the VPN', text: 'If they are staying but no longer need the VPN, the seat can be revoked on its own.' },
      ]),
    },
    demo: {
      title: 'Click through it first',
      intro: whenOpen('No sign-up needed. Walk through setup and staff management yourself. Nothing is charged and nothing you do is submitted.', 'See how seats are counted and how you get one back when someone leaves. Nothing is charged and nothing you do here is submitted. Managing it online yourself is not open yet: apply, and we contact you to confirm and set it up.'),
    },
    pricing: {
      title: 'Pricing',
      intro: `Individual and team VPNs are from ${sharedPrice} per person per month. The dedicated VPN is ${dedicatedPrice} per gateway per month and includes: ${dedicated.included.en.join('; ')}. Extra seats and traffic are quoted separately. ${prepayment.en}`,
    },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'What is the difference between the basic and dedicated VPN?', a: 'The basic VPN shares servers and regional exits with other customers, is charged per person and has no fixed IP. The dedicated VPN gives your company its own server and fixed outbound IPv4, charged per gateway. If you need no allowlist and sharing is fine, basic will do.' },
        { q: 'What is a fixed outbound IP good for?', a: 'Traffic from your team leaves through the same address, so a client system or code repository can allow that address and keep others out. The basic and standalone VPNs do not include one.' },
        { q: 'What happens when an employee leaves?', a: whenOpen('Your admin deactivates their account. The VPN seat is taken back at the same time and can go to someone else.', 'Your admin tells us, and we deactivate the account. The VPN seat is taken back at the same time and can go to someone else.') },
        { q: 'Does it work from mainland China?', a: 'Plainly: we do not promise cross-border connections from mainland China. If any of your team are there, tell us when you apply and do not assume it will work.' },
        { q: 'Can you set it up anywhere else?', a: 'Tell us where your team is. We check the local rules and confirm whether we can provide the service before going further.' },
        { q: 'Can we use it now and pay at the end of the month?', a: `No. ${prepayment.en}` },
        { q: 'Can I buy it just for myself?', a: `Yes. Choose the standalone VPN, from ${sharedPrice} per month, with no company name needed. Like the basic VPN, it uses shared servers and has no fixed IP.` },
        { q: 'What if the dedicated plan is not big enough?', a: `The plan includes: ${dedicated.included.en.join('; ')}. Ask us for a price on extra seats or traffic.` },
      ],
    },
    cta: {
      title: 'Tell us about your setup',
      text: 'How many people, where they are, and whether you need a fixed IP. Those three answers are enough to start.',
    },
  },
};

export const macPage: Record<Locale, PageCopy> = {
  zh: {
    title: '云端 Mac 租用：没有 Mac 也能做 iOS 开发',
    description: whenOpen('手上只有 Windows 或 iPad，也能在浏览器里打开真正的 macOS 桌面，用 Xcode 写代码、用模拟器测试、打包，再通过 TestFlight 发到 iPhone。按小时买。', '不用先买一台 Mac，也能用 Xcode 写代码、用模拟器测试、打包，再通过 TestFlight 发到 iPhone。按小时计费，提交申请后我们联系你确认并开通。'),
    lead: 'App 想做 iOS 版，手边却只有一台 Windows，总不能为了试一下先搬台 Mac 回家吧。' + whenOpen('我们让你在浏览器里打开一台真正的 macOS 桌面，一位客户独占一台，按小时买着用。', '我们给你准备一台真正的 Mac，一位客户独占一台，按小时计费。先提交申请，机型、时间和连接方式都和你确认好再开通。'),
    audience: {
      title: '适合谁',
      items: [
        { title: '没有 Mac 的开发者', text: whenOpen('在 Windows、Mac 或 iPad 的浏览器里用 Xcode（苹果官方写 App 的工具）写代码、用模拟器测试和打包。', '用 Xcode（苹果官方写 App 的工具）写代码、用模拟器测试和打包，不用先买一台 Mac。') },
        { title: '偶尔才发一版的团队', text: '只在打包、发测试版的那几天用，没用完的小时数留着下次。' },
        { title: '需要自动构建的开发团队', text: whenOpen('用 SSH（在自己电脑的命令行里连过去）、VS Code 远程开发，或接 CI（代码一提交就自动构建）。', '想接 CI（代码一提交就自动构建），把你们现在的流程写在申请里，我们先看能不能接。') },
        { title: '天天长时间用的人', text: `可以看${australianMac.zh}：放在澳洲的实体机，一个客户独用，按月固定价，不用算小时数。${auTerm.zh}` },
        { title: '不适合', text: '需要把手机插上去真机调试的，以及想拿来剪视频或日常办公的。云端 Mac 只能用于软件开发和测试。' },
      ],
    },
    steps: {
      title: '怎么用',
      intro: whenOpen('开机要等机器准备好，能连上之后才开始算时间。', applyNote.zh + '机器准备好、能连上之后，才开始算时间。'),
      items: whenOpen([
        { title: '选机房和机型，买小时数', text: `${macHours.min} 小时起买，小时数只能用在你选的机房和机型上。` },
        { title: '开机', text: '点「开机」，等机器准备好。' },
        { title: '打开桌面', text: '点「打开桌面」，浏览器新标签页里直接出现 macOS，不用装软件，也不用输密码。' },
        { title: '写代码、测试、发版', text: 'Xcode 写完用模拟器测，打包后用 TestFlight（苹果的测试分发，手机上装测试版）发到 iPhone。' },
        { title: '用完点暂停', text: '记得点「暂停」。只关标签页等于人走了灯没关，小时数还在扣。' },
      ], [
        { title: '选机房和机型', text: `挑一款机型，想好大概用几小时，${macHours.min} 小时起。小时数只能用在你选的机房和机型上。` },
        { title: '提交申请', text: '写清楚想什么时候用、用来做什么。这一步不收钱。' },
        { title: '我们联系你确认', text: '确认当时有没有机器、怎么连接、总价多少，都说好了再充值。' },
        { title: '开通后开始用', text: '用 Xcode 写完，模拟器测过，打包后用 TestFlight（苹果的测试分发，手机上装测试版）发到 iPhone。' },
      ]),
    },
    manage: {
      title: whenOpen('怎么连、谁能用', '开通前一起说清楚的事'),
      intro: whenOpen('平时用浏览器就够了，习惯命令行的开发同事也有别的入口。', '每个团队用法不一样，下面这几件写在申请里，我们好早点给你准信。'),
      items: whenOpen([
        { title: '浏览器桌面', text: '支持全屏、复制粘贴、上传和下载文件。同一台机器同一时间只能一个人用桌面。' },
        { title: 'SSH 和 VS Code', text: '先上传自己的公钥，之后可以用 SSH 连接、用 VS Code 远程开发，或接 CI。' },
        { title: '屏幕共享', text: '自己有 Mac 的话，也可以用系统自带的「屏幕共享」连过去。' },
        { title: '管理员控制权限', text: '管理员决定哪些员工能用，员工停用后马上断开。' },
        { title: '装好了再交给你', text: '预装 Xcode 和命令行工具、Homebrew、Git、Node、CocoaPods、fastlane、Chrome。' },
      ], [
        { title: '你用什么电脑连', text: 'Windows、Mac 还是 iPad，习惯看桌面还是用命令行。连接方式开通前和你定好。' },
        { title: '要装什么软件', text: '写上 Xcode 版本和你要用的工具，我们确认能不能提前装好。' },
        { title: '谁会用', text: '一个人用还是几个同事轮着用，名单由你们的管理员定。' },
        { title: '哪几天用', text: '有发版日期就写上，我们先看那几天有没有机器。' },
      ]),
    },
    demo: {
      title: '先点一遍看看',
      intro: whenOpen('不用注册，从选机型、买小时数、开机到暂停，直接点一遍，最后看看扣了几小时。不收钱，也不会提交任何信息。', '小时数怎么扣，点一遍就明白了。这里不收钱，也不会提交任何信息。自助开机和关机还没开放，想用就提交申请，我们联系你确认并开通。'),
    },
    pricing: {
      title: '价格',
      intro: `按机房和机型定价，先充值，再用小时数，${macHours.min} 小时起，已含 ${macDiskGb} GB 硬盘和流量。${macDiscounts.zh}${macUnusedRule.zh}长时间天天用，可以看下面的${australianMac.zh}，${australianMac.monthly} / 月。`,
    },
    faq: {
      title: '常见问题',
      items: [
        { q: '没有 Mac，能不能上架 iOS App？', a: '开发、测试、打包和发 TestFlight 都可以在云端 Mac 上做，上架要用到的 Apple ID 和开发者证书由你自己登录操作。能不能通过审核由 Apple 决定。' },
        { q: '最少扣几小时？', a: `每次从开机到关机最少扣 ${macHours.minPerStart} 小时，中间暂停不扣。小时数 ${macHours.min} 小时起。` },
        { q: '人走了、连接断开，还扣不扣？', a: `扣。断开连接不等于停机，暂停或关机才停止扣时。开机满 ${macHours.windowHours} 小时的时候如果还暂停着，会自动关机。` },
        { q: '连续几天都要用怎么办？', a: `可以保留机器，不用每次重新开机。首个 ${macHours.windowHours} 小时之后，每 ${macHours.windowHours} 小时最少扣 ${macHours.minPerStart} 小时，不满 ${macHours.windowHours} 小时按比例算。` },
        { q: '文件保留多久？', a: `关机后保留 ${macHours.keepDataDays} 天，不另收费，清掉前会提醒你。重要文件还是自己备一份。` },
        { q: '能不能插自己的 iPhone？', a: '不能，没法用数据线把你的手机接到云端的机器上。请用模拟器测，或者通过 TestFlight 装到手机上测。' },
        { q: '没用完能不能退？', a: `${macUnusedRule.zh}如果是我们的故障、没有空机或开不起来，不扣小时数。` },
        { q: '价格里包含什么？流量用超了怎么办？', a: `包含 ${macDiskGb} GB 硬盘和网络流量，每买 24 小时送 ${macTraffic.gbPerDay} GB，按小时数比例累计。${macTrafficRule.zh}` },
        { q: '小时数用完了会欠费吗？', a: `不会。机器先暂停，给你 ${macHours.graceMinutes} 分钟加买。` },
        { q: 'Apple ID 和开发者证书谁保管？', a: '你自己登录、自己保管。使用前需要同意 Apple 的许可条款。' },
      ],
    },
    cta: {
      title: '想做 iOS 版就先动起来',
      text: '先挑一个机房和机型，开通前我们会确认当时有没有机器。',
    },
  },
  en: {
    title: 'Cloud Mac Rental for iOS Development Without a Mac',
    description: whenOpen('Open a real macOS desktop in your browser from Windows or iPad. Build in Xcode, test in the simulator and send builds to your iPhone with TestFlight.', 'Build in Xcode, test in the simulator and send builds to your iPhone with TestFlight, without buying a Mac. Charged by the hour. Apply and we set it up with you.'),
    lead: 'You want an iOS version of your app, but the machine on your desk runs Windows. ' + whenOpen('Open a real macOS desktop in your browser instead: one Mac, yours alone, paid for by the hour.', 'We can get a real Mac ready for you instead: yours alone, charged by the hour. Apply first, and we agree the model, the dates and how you connect before setting it up.'),
    audience: {
      title: 'Who it is for',
      items: [
        { title: 'Developers without a Mac', text: 'Write code in Xcode (Apple’s own app-building tool), test in the simulator and package your app' + whenOpen(' from a browser on Windows, Mac or iPad.', ', without buying a Mac first.') },
        { title: 'Teams that release now and then', text: 'Use a Mac only on the days you have a build to ship, and keep unused hours for next time.' },
        { title: 'Teams with automated builds', text: whenOpen('Connect over SSH (from your own command line), develop remotely in VS Code, or hook up CI (which builds your code each time you commit).', 'Want to hook up CI, which builds your code each time you commit? Describe your current setup when you apply, and we check whether it can connect.') },
        { title: 'All-day, every-day users', text: `Look at the ${australianMac.en}: a physical machine for one customer at a fixed monthly price, with no hours to count. ${auTerm.en}` },
        { title: 'Not a good fit', text: 'Debugging on a handset plugged in by cable, video editing or everyday office work. Cloud Macs are for software development and testing only.' },
      ],
    },
    steps: {
      title: 'How it works',
      intro: whenOpen('The Mac needs a while to get ready. Your time only counts once you can connect.', applyNote.en + ' Your time only counts once the Mac is ready and you can connect.'),
      items: whenOpen([
        { title: 'Pick a location and model, then buy hours', text: `Hours start at ${macHours.min} and apply to the location and model you choose.` },
        { title: 'Start the Mac', text: 'Press Start and wait until the Mac is ready.' },
        { title: 'Open the desktop', text: 'Press Open desktop and macOS appears in a new browser tab. Nothing to install and no password to type.' },
        { title: 'Build, test, ship', text: 'Code in Xcode, test in the simulator, then send the build to your iPhone with TestFlight (Apple’s way of installing test versions).' },
        { title: 'Pause when you finish', text: 'Closing the tab is like leaving the lights on: your hours keep counting until you press Pause.' },
      ], [
        { title: 'Pick a location and model', text: `Choose a model and roughly how many hours you need, from ${macHours.min}. Hours apply to the location and model you choose.` },
        { title: 'Apply', text: 'Tell us when you need the Mac and what for. Nothing is charged at this step.' },
        { title: 'We contact you', text: 'We confirm that a Mac is available, how you connect and the total price. You top up only after that.' },
        { title: 'Build, test, ship', text: 'Once it is set up, code in Xcode, test in the simulator, then send the build to your iPhone with TestFlight (Apple’s way of installing test versions).' },
      ]),
    },
    manage: {
      title: whenOpen('Ways to connect, and who can', 'What we settle before setup'),
      intro: whenOpen('The browser covers everyday work, and developers who live in the terminal have other ways in.', 'Every team works differently. Put these in your application and we can give you a firm answer sooner.'),
      items: whenOpen([
        { title: 'Desktop in the browser', text: 'Full screen, copy and paste, and file upload and download. One person at a time can use a Mac’s desktop.' },
        { title: 'SSH and VS Code', text: 'Upload your public key first, then connect over SSH, work remotely from VS Code or plug in your CI.' },
        { title: 'Screen Sharing', text: 'If you have a Mac of your own, you can also connect with the built-in Screen Sharing app.' },
        { title: 'Admin-controlled access', text: 'Your admin chooses which staff can use it. Deactivating someone disconnects them straight away.' },
        { title: 'Ready to work', text: 'Xcode and its command line tools, Homebrew, Git, Node, CocoaPods, fastlane and Chrome are already installed.' },
      ], [
        { title: 'What you connect from', text: 'Windows, Mac or iPad, and whether you prefer a desktop or the command line. We agree how you connect before setup.' },
        { title: 'The software you need', text: 'List your Xcode version and tools. We confirm whether they can be installed in advance.' },
        { title: 'Who will use it', text: 'Just you, or a few colleagues taking turns? Your admin decides who is on the list.' },
        { title: 'Which days', text: 'Give us your release date if you have one, and we check for a Mac on those days first.' },
      ]),
    },
    demo: {
      title: 'Click through it first',
      intro: whenOpen('No sign-up needed. Choose a model, buy hours, start the Mac and pause it, then see how many hours that used. Nothing is charged and nothing you do is submitted.', 'Click through once and see how the hours are counted. Nothing is charged and nothing you do here is submitted. Starting and stopping a Mac yourself is not open yet: apply, and we contact you to confirm and set it up.'),
    },
    pricing: {
      title: 'Pricing',
      intro: `Rates depend on location and model. Top up, then use hours from ${macHours.min} upwards, with a ${macDiskGb} GB disk and traffic included. ${macDiscounts.en} ${macUnusedRule.en} For long daily use, see the ${australianMac.en} below at ${australianMac.monthly} per month.`,
    },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'Can I publish an iOS app without owning a Mac?', a: 'You can build, test, package and send TestFlight builds from a cloud Mac, signing in with your own Apple ID and developer certificate to publish. Apple decides whether your app passes review.' },
        { q: 'What is the minimum charge each time?', a: `Each session, from startup to shutdown, uses at least ${macHours.minPerStart} hours. Paused time is not counted. The smallest amount of hours is ${macHours.min}.` },
        { q: 'If I disconnect, do the hours keep counting?', a: `Yes. Disconnecting does not stop the Mac; a pause or a shutdown stops the clock. A Mac still paused at the ${macHours.windowHours}-hour mark shuts down.` },
        { q: 'What if I need it for several days running?', a: `The Mac can be kept for you, so you skip the next startup. After the first ${macHours.windowHours} hours, each further ${macHours.windowHours} hours uses at least ${macHours.minPerStart} hours, or a proportional share of that.` },
        { q: 'How long are my files kept?', a: `For ${macHours.keepDataDays} days after shutdown at no extra charge, with a reminder before they are cleared. Back up anything important.` },
        { q: 'Can I plug in my own iPhone?', a: 'No, there is no way to cable your phone to a Mac in the cloud. Test in the simulator, or install the build on your phone through TestFlight.' },
        { q: 'Can I get a refund for unused hours?', a: `${macUnusedRule.en} If we have a fault, no Mac is available or it fails to start, no hours are used.` },
        { q: 'What does the price include, and what if I use more traffic?', a: `A ${macDiskGb} GB disk and network traffic: ${macTraffic.gbPerDay} GB for every 24 hours you buy, in proportion to your hours. ${macTrafficRule.en}` },
        { q: 'Will I owe money if my hours run out?', a: `No. The Mac pauses and gives you ${macHours.graceMinutes} minutes to buy more.` },
        { q: 'Who looks after my Apple ID and certificates?', a: 'You do. You sign in and keep them yourself. You also need to accept Apple’s licence terms before use.' },
      ],
    },
    cta: {
      title: 'Get your iOS build moving',
      text: 'Choose a location and model. We confirm that a machine is available before setting you up.',
    },
  },
};

export const homeEntry: Record<Locale, { title: string; subtitle: string; vpn: string; mac: string }> = {
  zh: {
    title: '企业 VPN 和云端 Mac',
    subtitle: '团队上网的账号有人管，手边没有 Mac 也能做 iOS 开发。',
    vpn: '了解企业 VPN',
    mac: '了解云端 Mac',
  },
  en: {
    title: 'Business VPN and cloud Macs',
    subtitle: 'Keep your team’s VPN access in order, and build for iOS without owning a Mac.',
    vpn: 'Explore business VPN',
    mac: 'Explore cloud Macs',
  },
};
