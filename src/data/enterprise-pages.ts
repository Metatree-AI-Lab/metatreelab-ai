import type { Locale } from '../config/site';
import { applyNote, whenOpen } from './apply';
// Prices and rules come from enterprise.ts. No numbers are written out here.
import { auTerm, australianMac, macDayRule, macDiskGb, macHours, macTraffic, macTrafficRule, macUnusedRule } from './enterprise';
import { aiPage } from './ai-page';
import { aiSetupPage } from './ai-setup-page';
import { offerById, type OfferId } from './offers';
import { dedicatedMacPage, dedicatedVpnPage, personalVpnPage, teamVpnPage, vpnPage } from './offer-pages';

type Item = { title: string; text: string; /** Another page that answers this better. */ href?: string; more?: string };
export type PageCopy = {
  title: string;
  description: string;
  lead: string;
  audience: { title: string; items: Item[] };
  includes?: { title: string; items: string[] };
  /** What the customer has ready before the start. */
  prepare?: { title: string; items: string[] };
  compare?: { title: string; intro: string; columns: string[]; rows: { name: string; cells: string[] }[] };
  steps: { title: string; intro: string; items: Item[] };
  manage?: { title: string; intro: string; items: Item[] };
  demo?: { title: string; intro: string };
  pricing?: { title: string; intro: string };
  faq: { title: string; items: { q: string; a: string }[] };
  cta: { title: string; text: string };
};

const macPage: Record<Locale, PageCopy> = {
  zh: {
    title: '云端 Mac 租用：没有 Mac 也能做 iOS 开发',
    description: whenOpen('手上只有 Windows 或 iPad，也能在浏览器里打开真正的 macOS 桌面，用 Xcode 写代码、用模拟器测试、打包，再通过 TestFlight 发到 iPhone。按天或按小时买。', '不用先买一台 Mac，也能用 Xcode 写代码、用模拟器测试、打包，再通过 TestFlight 发到 iPhone。按天或按小时计费，提交申请后我们联系你确认并开通。'),
    lead: 'App 想做 iOS 版，手边却只有一台 Windows，总不能为了试一下先搬台 Mac 回家吧。' + whenOpen('我们让你在浏览器里打开一台真正的 macOS 桌面，一位客户独占一台，按天或按小时买着用。', '我们给你准备一台真正的 Mac，一位客户独占一台，按天或按小时计费。先提交申请，机型、时间和连接方式都和你确认好再开通。'),
    audience: {
      title: '适合谁',
      items: [
        { title: '没有 Mac 的开发者', text: whenOpen('在 Windows、Mac 或 iPad 的浏览器里用 Xcode（苹果官方写 App 的工具）写代码、用模拟器测试和打包。', '用 Xcode（苹果官方写 App 的工具）写代码、用模拟器测试和打包，不用先买一台 Mac。') },
        { title: '偶尔才发一版的团队', text: '只在打包、发测试版的那几天用，没用完的小时数留着下次。' },
        { title: '需要自动构建的开发团队', text: whenOpen('用 SSH（在自己电脑的命令行里连过去）、VS Code 远程开发，或接 CI（代码一提交就自动构建）。', '想接 CI（代码一提交就自动构建），把你们现在的流程写在申请里，我们先看能不能接。') },
        { title: '天天长时间用的人', text: `可以看${australianMac.zh}：放在澳洲的实体机，一个客户独用，按月固定价，不用算小时数。${auTerm.zh}`, href: offerById('dedicated-mac').path, more: `看${australianMac.zh}` },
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
      title: '租一台云端 Mac',
      intro: `选一款，${macHours.min} 小时起。怎么扣，选好机型就会写明。`,
    },
    faq: {
      title: '常见问题',
      items: [
        { q: '没有 Mac，能不能上架 iOS App？', a: '开发、测试、打包和发 TestFlight 都可以在云端 Mac 上做，上架要用到的 Apple ID 和开发者证书由你自己登录操作。能不能通过审核由 Apple 决定。' },
        { q: 'M1 怎么算？', a: `按天。${macDayRule.zh}` },
        { q: '其他机型怎么算？', a: `按小时。每次从开机到关机最少扣 ${macHours.minPerStart} 小时，中间暂停不扣，${macHours.min} 小时起买。` },
        { q: '人走了、连接断开，还扣不扣？', a: `扣。断开连接不等于停机，暂停或关机才停止扣时。开机满 ${macHours.windowHours} 小时的时候如果还暂停着，会自动关机。` },
        { q: '连续几天都要用怎么办？', a: `可以保留机器，不用每次重新开机。首个 ${macHours.windowHours} 小时之后，M1 每天扣一天，其他机型每 ${macHours.windowHours} 小时最少扣 ${macHours.minPerStart} 小时，不满 ${macHours.windowHours} 小时按比例算。` },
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
    description: whenOpen('Open a real macOS desktop in your browser from Windows or iPad. Build in Xcode, test in the simulator and send builds to your iPhone with TestFlight.', 'Build in Xcode, test in the simulator and send builds to your iPhone with TestFlight, without buying a Mac. Charged by the day or the hour. Apply and we set it up with you.'),
    lead: 'You want an iOS version of your app, but the machine on your desk runs Windows. ' + whenOpen('Open a real macOS desktop in your browser instead: one Mac, yours alone, paid for by the day or the hour.', 'We can get a real Mac ready for you instead: yours alone, charged by the day or the hour. Apply first, and we agree the model, the dates and how you connect before setting it up.'),
    audience: {
      title: 'Who it is for',
      items: [
        { title: 'Developers without a Mac', text: 'Write code in Xcode (Apple’s own app-building tool), test in the simulator and package your app' + whenOpen(' from a browser on Windows, Mac or iPad.', ', without buying a Mac first.') },
        { title: 'Teams that release now and then', text: 'Use a Mac only on the days you have a build to ship, and keep unused hours for next time.' },
        { title: 'Teams with automated builds', text: whenOpen('Connect over SSH (from your own command line), develop remotely in VS Code, or hook up CI (which builds your code each time you commit).', 'Want to hook up CI, which builds your code each time you commit? Describe your current setup when you apply, and we check whether it can connect.') },
        { title: 'All-day, every-day users', text: `Look at the ${australianMac.en}: a physical machine for one customer at a fixed monthly price, with no hours to count. ${auTerm.en}`, href: offerById('dedicated-mac').path, more: 'See the dedicated Mac' },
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
      title: 'Rent a cloud Mac',
      intro: `Choose a model, from ${macHours.min} hours. How a start is counted is shown once you pick one.`,
    },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'Can I publish an iOS app without owning a Mac?', a: 'You can build, test, package and send TestFlight builds from a cloud Mac, signing in with your own Apple ID and developer certificate to publish. Apple decides whether your app passes review.' },
        { q: 'How is an M1 counted?', a: `By the day. ${macDayRule.en}` },
        { q: 'And the other models?', a: `By the hour. Each session, from startup to shutdown, uses at least ${macHours.minPerStart} hours. Paused time is not counted. The smallest amount of hours is ${macHours.min}.` },
        { q: 'If I disconnect, do the hours keep counting?', a: `Yes. Disconnecting does not stop the Mac; a pause or a shutdown stops the clock. A Mac still paused at the ${macHours.windowHours}-hour mark shuts down.` },
        { q: 'What if I need it for several days running?', a: `The Mac can be kept for you, so you skip the next startup. After the first ${macHours.windowHours} hours, an M1 uses one day for each day it is kept. Other models use at least ${macHours.minPerStart} hours for each further ${macHours.windowHours}, or a proportional share of that.` },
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

/** The page of each service, and the one that compares the VPNs. */
export const offerPages: Record<OfferId | 'vpn', Record<Locale, PageCopy>> = {
  'vpn': vpnPage,
  'basic-vpn': personalVpnPage,
  'team-vpn': teamVpnPage,
  'dedicated-vpn': dedicatedVpnPage,
  'cloud-mac': macPage,
  'dedicated-mac': dedicatedMacPage,
  'ai-membership': aiPage,
  'ai-setup': aiSetupPage,
};

export const homeEntry: Record<Locale, { title: string; subtitle: string }> = {
  zh: {
    title: '企业 VPN、云端 Mac 和 AI 会员',
    subtitle: '团队上网和用 AI 的账号有人管，手边没有 Mac 也能做 iOS 开发。',
  },
  en: {
    title: 'Business VPN, cloud Macs and AI membership',
    subtitle: 'Keep your team’s VPN and AI access in order, and build for iOS without owning a Mac.',
  },
};
