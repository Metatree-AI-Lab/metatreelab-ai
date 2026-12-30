import type { Locale } from '../config/site.ts';
import { enterpriseServices, macDiskGb, macHours, macPlaces, macTraffic, overagePrice, prepayment } from './enterprise.ts';

/** A string is a paragraph, a list of strings is a bullet list. */
export type LegalPage = { title: string; description: string; lead: string; sections: { id: string; title: string; body: (string | string[])[] }[] };

const { min, minPerStart, minPerStartM1, keepDataDays, windowHours, graceMinutes } = macHours;
const { gbPerDay, alertPercents } = macTraffic;
const dedicated = enterpriseServices[1];

export const terms: Record<Locale, LegalPage> = {
  zh: {
    title: '服务条款',
    description: 'Metatree AI Lab 企业账号、企业 VPN、云端 Mac、AI 会员和代付订阅的服务条款：付款、退款、用量、文件保留、禁止用途和停用规则。',
    lead: 'Metatree AI Lab 是 Jobpin Pty Ltd（一家澳大利亚公司）提供服务时使用的名称，网站是 metatreelab.ai。本条款里的“我们”指 Jobpin Pty Ltd，“你”指注册和使用服务的公司，以及代表公司操作的人。',
    sections: [
      {
        id: 'scope-and-account',
        title: '适用范围和账号',
        body: [
          '本条款适用于企业账号、个人账号、VPN、云端 Mac、AI 会员和代付订阅。',
          '注册时，你声明自己有权代表公司。注册的人成为管理员，可以充值、购买、增加和减少员工。管理员对员工的使用负责。',
          [
            '账号信息要真实。',
            '一个账号只给一个人用，不能共用。',
            '密码由使用者自己保管。',
          ],
        ],
      },
      {
        id: 'payment',
        title: '付款和余额',
        body: [
          prepayment.zh,
          '价格和余额都按澳元算。页面上的美元和人民币价格是取整后的参考价。你可以用美元或人民币充值，付款前会显示实际要付多少、到账多少澳元。',
          '付款经支付平台确认后，才计入余额。',
          '余额不够时，你不能购买，服务不会续期，或者会暂停。不会因此产生欠款。',
        ],
      },
      {
        id: 'refunds',
        title: '退款和你的法定权利',
        body: [
          '没用完的余额和 Mac 小时数不退款，只能继续使用。法律另有规定的除外。',
          '本条款不排除、不限制澳大利亚消费者法和其他法律赋予你、并且不能通过合同排除的权利。本条款的其他内容都以此为前提。',
        ],
      },
      {
        id: 'vpn',
        title: '企业 VPN',
        body: [
          'VPN 按月购买，从开通当天起算一个月。个人套餐一个月一个价，团队套餐按席位收费，专属套餐按网关收费。',
          '个人套餐有两种，不能同时开。个人 VPN 可以在提供的国家之间随时换。轻量版开通时选一个国家，只能连这个国家，每次续费时可以换，月中不能换。从轻量版升级到个人 VPN 时，轻量版剩下的天数按比例抵扣。',
          '套餐默认到期自动续费，你可以关掉。续费时余额不够，套餐会停用。之后充值不会自动恢复，需要重新购买。',
          '企业自己暂停套餐，不会延长有效期。',
          '提供哪些地区，以购买时可以选择的为准。我们不承诺连接速度和可用率，也不承诺能从中国大陆跨境连接。',
          '专属套餐包括：',
          [...dedicated.included.zh],
          '下单时，费用先从余额中冻结，开通成功才扣款。没有开通成功的，冻结的金额全部解冻。',
          '专属套餐的流量按 UTC 时间的自然月计算，和付费的月份不一定同一天开始。当月的网关总流量用完后，要到下个自然月才能继续使用。',
          '专属网关和固定 IP 在套餐到期后保留 7 天。在这期间重新购买，IP 不变；过期后删除。',
        ],
      },
      {
        id: 'mac-hours',
        title: '云端 Mac 的小时数和计时',
        body: [
          '购买',
          [
            `最少买 ${min} 小时，按整小时购买。M1 按整天购买，一天是 24 小时。`,
            '小时数绑定购买时选的机房和机型，不会过期。',
            '一般不能换机型。只有原机型没有空机时，才可以按一比一换到同价或更低价、当时有空机的机型。',
            '没有空机时不能购买，也不能开机，不扣小时数和费用。',
          ],
          '计时和扣除',
          [
            '能连上机器才开始计时。暂停或关机后停止计时。只关掉网页不会停止计时。',
            '从开机到关机算一次。每次最少扣多少看机型，以购买时页面写明的为准。',
            `M1：每次开机扣 ${minPerStartM1} 小时，从能连上时算起的 ${minPerStartM1} 小时内可以随时连接和使用，不再另外扣。`,
            `其他机型：每次最少扣 ${minPerStart} 小时。`,
            '剩余的小时数不够最少扣的，扣完为止。',
            `开了“保留机器”时，第一个 ${windowHours} 小时之后，每 ${windowHours} 小时 M1 扣 ${minPerStartM1} 小时，其他机型最少扣 ${minPerStart} 小时，不满 ${windowHours} 小时的按比例计算。`,
            `没开“保留机器”时，暂停中的机器会在 ${windowHours} 小时窗口结束时自动关机。`,
            `小时数用完后，机器暂停。${graceMinutes} 分钟内不加买，机器会关机。`,
          ],
          '取消和预约',
          [
            `机器已经开始准备后取消开机，M1 扣 ${minPerStartM1} 小时，其他机型最少扣 ${minPerStart} 小时。`,
            '预约的开机，在机器开始准备前取消，不扣小时数。',
          ],
        ],
      },
      {
        id: 'mac-files',
        title: '云端 Mac 的硬盘和文件',
        body: [
          `价格包含 ${macDiskGb} GB 工作盘。`,
          `每次关机后，工作盘上的文件保留 ${keepDataDays} 天，不另收费。我们在清除前 1 天发邮件提醒，之后永久清除，清除后无法恢复。`,
          [
            '只有工作盘上的文件会保留。机器自带的内置固态硬盘每次关机都会清空。',
            '换机型时，文件不会跟过去。',
            `公司账号被停用期间，这 ${keepDataDays} 天照常计算。`,
          ],
          '请你自己做好备份。',
        ],
      },
      {
        id: 'mac-traffic',
        title: '云端 Mac 的流量',
        body: [
          `每买 ${windowHours} 小时送 ${gbPerDay} GB 流量，按购买小时数的比例计算。整家公司的 Mac 合用。`,
          [
            '只计算从 Mac 传出的数据，桌面画面也算。',
            '1 GB 是 10 亿字节。',
            '从开机到关机都计算，暂停中传出的数据也算。',
          ],
          `送的流量用完后，按整 GB 从余额扣费，每 GB ${overagePrice}，实际只扣澳元。已经扣费、还没用完的部分留着继续用。`,
          `流量用到 ${alertPercents.join('% 和 ')}% 时，我们各发一次邮件提醒。`,
          '余额不够支付超出的流量时，Mac 会暂停，不会产生欠款。流量读数会晚几分钟，暂停前因此多用的部分不补收。',
        ],
      },
      {
        id: 'apple-terms',
        title: 'Apple 的条款和使用限制',
        body: [
          '使用云端 Mac，你要同意 Apple 的 macOS 软件许可协议：https://www.apple.com/legal/sla/ 。每个使用的人都要各自同意。',
          [
            `Mac 以 ${windowHours} 小时为一个租期租给你的公司。租期内只归你公司独占使用，即使提前关机，也不会在该租期内转给别人。`,
            '只能用于软件开发和测试，例如写代码、编译、测试和自动化构建。不能用于日常办公、视频剪辑等其他用途。',
            '不能转租。',
            'Apple ID 和开发者证书由你自己登录和保管。',
          ],
        ],
      },
      {
        id: 'ai',
        title: 'AI 会员',
        body: [
          '按席位购买，月付或年付，费用先从余额扣。余额不够就不开通、不续费，不会欠费。',
          [
            '每个席位每月有自己的积分，用完就停，用不完不结转。年付也是每月给一次。',
            '到期前余额够就自动续费，可以随时关掉。续费按当时公布的价格扣，涨价会提前通知。',
            '不再续费的席位用到到期日，已付的费用不退，法律另有要求的除外。',
            '席位可以换人，这个月已经用掉的积分不重新算。',
            '停用员工、收回席位或停用公司后，对话和密钥立即失效。',
          ],
          '能用的模型会增减，以企业门户里的列表为准。模型连不上而没有回答时，不扣积分。',
          'AI 会出错，重要的内容请自己核对。不要把席位或密钥转给公司以外的人，也不要转卖。使用时还要遵守所选模型供应商的使用规则。',
        ],
      },
      {
        id: 'subscription-payments',
        title: '代付订阅',
        body: [
          '你没有合适的信用卡时，我们可以每月替你付你本人账号的官方订阅费，支持的产品和套餐以下单页为准。你先从余额付给我们，我们再付给官方。',
          [
            '每月的价格里已经包含我们的服务费。付款前会写清每月付多少、其中多少是服务费、最多替你付多少官方订阅费，官方收的税也算在里面。',
            '账号必须是你本人的，由你自己注册、自己完成身份验证。你所在的国家或地区要在官方支持的名单里。',
            '我们还没付给官方时你取消，全额退回余额。已经付给官方的，这个月不退，法律另有要求的除外。',
            '官方实收比额度少时，差额按下单时页面写明的规则退回余额。',
            '从我们付给官方那天起算一个月，到期从余额扣下个月的费用，可以随时停止续订。余额不够就暂停，不会欠费。',
            '官方涨价、你选的那一档不够付时，我们先问你，不会自动多扣。',
          ],
          '我们是独立的服务方，不代表 Anthropic 或 OpenAI。账号能不能开通、能不能一直用，由官方按它们的规则决定。不要把密码、验证码、银行卡或证件发给我们。',
        ],
      },
      {
        id: 'acceptable-use',
        title: '禁止的用途',
        body: [
          '你和你的员工不能用我们的服务做这些事：',
          [
            '违反法律。',
            '攻击、扫描或入侵他人的系统。',
            '发送垃圾邮件，或传播恶意软件。',
            '侵犯他人的权利。',
            '挖矿。',
            '把账号或服务转卖、出租给公司以外的人。',
            '绕过用量限制或安全措施。',
            '规避当地法律。',
            '用本服务或模型的输出去蒸馏（model distillation）、训练或微调其他模型。',
            '用脚本批量抓取模型的输出来做训练数据。',
          ],
          '发现有人用输出蒸馏或训练其他模型，或者批量抓取输出，我们可以暂停相关席位或整个账号的服务。',
          '使用者要自己确认，所在国家或地区允许使用 VPN。',
        ],
      },
      {
        id: 'faults',
        title: '开机失败和故障',
        body: [
          [
            '开机失败、机器没有开起来的，这次扣的小时数全部退回。',
            `使用途中因为我们的故障出问题的，退回当前这个 ${windowHours} 小时内扣的小时数。之前正常使用的部分不退。`,
          ],
          '退回的是小时数，不是现金。这一条不影响法律赋予你的权利。',
        ],
      },
      {
        id: 'suspension',
        title: '停用账号',
        body: [
          '出现以下情况时，我们可以停用公司账号或关掉机器：严重违反本条款、涉嫌违法、付款被撤销，或者存在安全风险。',
          '停用后：',
          [
            '管理员和员工都不能登录使用。',
            'VPN 配置立即失效。恢复后，员工要重新获取 VPN 配置。',
            `正在使用的 Mac 会断开并关机，按平时的规则结算：M1 扣 ${minPerStartM1} 小时，其他机型最少扣 ${minPerStart} 小时，还没开好的不扣。`,
            '剩余的余额和小时数保留，恢复后接着用。',
            '已经付费的 VPN 月份在停用期间照常计算。',
            `关机满 ${keepDataDays} 天的文件照常清除。`,
          ],
          '对停用有疑问，请写信到 hello@metatreelab.ai。',
          '管理员可以随时停用员工账号。',
        ],
      },
      {
        id: 'changes',
        title: '价格和条款的变化',
        body: [
          '价格和条款可能会变化，我们会在变更前通知你。',
          '你已经买的小时数和已经付费的 VPN 月份，按购买时的规则用完。',
        ],
      },
      {
        id: 'liability',
        title: '责任范围',
        body: [
          '在法律允许的范围内，我们对服务承担的责任是有限的。',
          '备份、你的内容和你对服务的使用，由你负责。',
          '上述限制不影响法律赋予你、并且不能通过合同排除的权利。',
        ],
      },
      {
        id: 'law-and-contact',
        title: '适用法律和联系方式',
        body: [
          '本条款适用澳大利亚法律。',
          '有问题请写信到 hello@metatreelab.ai。',
        ],
      },
    ],
  },
  en: {
    title: 'Terms of Service',
    description: 'Terms for Metatree AI Lab business accounts, business VPN and cloud Macs: payment, refunds, usage, file retention, prohibited uses and suspension.',
    lead: 'Metatree AI Lab is the name under which Jobpin Pty Ltd, an Australian company, provides these services at metatreelab.ai. In these terms, “we” means Jobpin Pty Ltd. “You” means the company that registers for and uses the services, and the people acting for it.',
    sections: [
      {
        id: 'scope-and-account',
        title: 'What these terms cover, and your account',
        body: [
          'These terms cover business and personal accounts, VPN, cloud Macs, AI membership and subscription payments.',
          'When you register, you confirm that you have authority to act for your company. The person who registers becomes an administrator, who can top up, make purchases, and add or remove employees. Administrators are responsible for how employees use the services.',
          [
            'Account details must be true.',
            'Each account is for one person only and must not be shared.',
            'Each user must keep their own password safe.',
          ],
        ],
      },
      {
        id: 'payment',
        title: 'Payment and your balance',
        body: [
          prepayment.en,
          'Prices and balances are in Australian dollars. The US dollar and Chinese yuan prices on our pages are rounded and for reference only. You can top up in US dollars or Chinese yuan. Before you pay, we show the exact amount you pay and the Australian dollars you get.',
          'A payment is added to your balance once the payment provider confirms it.',
          'If your balance is too low, you cannot make a purchase, or a service will not renew or will be paused. This never leaves you owing money.',
        ],
      },
      {
        id: 'refunds',
        title: 'Refunds and your legal rights',
        body: [
          'Unused balance and unused Mac hours are not refunded. You can only keep using them, unless the law requires otherwise.',
          'Nothing in these terms excludes or limits any right you have under the Australian Consumer Law or any other law that cannot be excluded by contract. Everything else in these terms is subject to this.',
        ],
      },
      {
        id: 'vpn',
        title: 'Business VPN',
        body: [
          'VPN is bought by the month, and each month runs from the day the service is activated. Personal plans have one price per month, team plans are charged per seat, and dedicated plans are charged per gateway.',
          'There are two personal plans, and only one can be open at a time. Personal VPN lets you switch between the available countries at any time. With Personal VPN Light you choose one country and can connect only there. You can change it at each renewal, but not during a month. If you upgrade from Light to Personal VPN, the unused days of Light come off the price in proportion.',
          'Plans renew automatically unless you turn renewal off. If your balance is too low at renewal, the plan stops. Topping up later does not restart it, so you need to buy it again.',
          'If your company pauses a plan itself, the expiry date does not move.',
          'The available locations are those you can select when you buy. We do not promise any connection speed or uptime, or that you can connect across the border from mainland China.',
          'A dedicated plan includes:',
          [...dedicated.included.en],
          'When you order, the fee is held from your balance. We charge it only once the service is successfully set up. If setup does not succeed, the whole amount held is released.',
          'Dedicated plan traffic is counted by calendar month in UTC, which may not start on the same day as your paid month. If the gateway uses up its traffic, the service stops until the next calendar month.',
          'We keep the dedicated gateway and fixed IP address for 7 days after the plan expires. If you buy again within that time, the IP address stays the same. After that, they are deleted.',
        ],
      },
      {
        id: 'mac-hours',
        title: 'Cloud Mac hours and timing',
        body: [
          'Buying hours',
          [
            `The minimum purchase is ${min} hours, in whole hours. M1 is sold in whole days of 24 hours.`,
            'Hours are tied to the location and model you choose when you buy, and do not expire.',
            'You generally cannot change models. Only if your model has no machine free can you move your hours, one for one, to a model at the same or a lower price that has a machine free at the time.',
            'If no machine is free, you cannot buy or start one, and nothing is deducted or charged.',
          ],
          'Timing and deductions',
          [
            'Timing starts once you can connect to the machine. It stops when the machine is paused or shut down. Closing the web page does not stop it.',
            'Each startup to shutdown counts as one session. The least a session uses depends on the model, as stated on the page when you buy.',
            `M1: each start uses ${minPerStartM1} hours. For ${minPerStartM1} hours from the moment you can connect, you can connect and use it at any time with nothing more deducted.`,
            `Other models: each session uses at least ${minPerStart} hours.`,
            'If you have fewer hours left than the minimum, only what is left is used.',
            `If “keep the machine” is on, then after the first ${windowHours} hours, each further ${windowHours} hours uses ${minPerStartM1} hours on an M1 and at least ${minPerStart} hours on other models, pro rata for a part period.`,
            `If “keep the machine” is off, a paused machine shuts down automatically at the end of its ${windowHours}-hour window.`,
            `When your hours run out, the machine pauses. If you do not buy more within ${graceMinutes} minutes, it shuts down.`,
          ],
          'Cancellations and bookings',
          [
            `If you cancel a startup after we have begun preparing the machine, ${minPerStartM1} hours are used on an M1 and at least ${minPerStart} hours on other models.`,
            'If you cancel a booked startup before we begin preparing the machine, no hours are used.',
          ],
        ],
      },
      {
        id: 'mac-files',
        title: 'Cloud Mac disk and files',
        body: [
          `The price includes a ${macDiskGb} GB work disk.`,
          `After each shutdown, files on the work disk are kept for ${keepDataDays} days at no extra cost. We email you a reminder 1 day before they are erased. They are then permanently erased and cannot be recovered.`,
          [
            'Only files on the work disk are kept. The machine’s built-in SSD is wiped at every shutdown.',
            'If you change models, your files do not move with you.',
            `The ${keepDataDays} days keep running while your company account is suspended.`,
          ],
          'You are responsible for keeping your own backups.',
        ],
      },
      {
        id: 'mac-traffic',
        title: 'Cloud Mac traffic',
        body: [
          `Every ${windowHours} hours you buy includes ${gbPerDay} GB of traffic, in proportion to the hours bought. All of your company’s Macs share it.`,
          [
            'Only data sent out of a Mac counts, including the desktop picture.',
            '1 GB is one billion bytes.',
            'Data is counted from startup to shutdown, including data sent while the machine is paused.',
          ],
          `Once the included traffic is used up, we charge your balance for each whole GB at ${overagePrice}. Only the Australian dollar amount is actually charged. Any part of a paid GB you have not used stays available.`,
          `We email you a reminder when you reach ${alertPercents.join('% and ')}% of your traffic.`,
          'If your balance cannot cover extra traffic, the Mac pauses and you do not owe anything. Traffic readings run a few minutes behind, and we do not charge for extra use before the pause that results from this delay.',
        ],
      },
      {
        id: 'apple-terms',
        title: 'Apple’s terms and permitted use',
        body: [
          'To use a cloud Mac, you must agree to Apple’s macOS software licence agreement at https://www.apple.com/legal/sla/ . Each person who uses a Mac must agree to it individually.',
          [
            `A Mac is leased to your company in ${windowHours}-hour lease periods. During a period it is for your company’s exclusive use, and it will not be given to anyone else in that period even if you shut it down early.`,
            'You may use it only for software development and testing, such as coding, compiling, testing and automated builds. You may not use it for other purposes such as everyday office work or video editing.',
            'You must not sublease it.',
            'You sign in with your own Apple ID and developer certificates, and you are responsible for keeping them safe.',
          ],
        ],
      },
      {
        id: 'ai',
        title: 'AI membership',
        body: [
          'Seats are bought by the month or by the year and paid from your balance first. If your balance does not cover them, nothing opens or renews and nothing is owed.',
          [
            'Each seat has its own credits every month. When they are used up it stops, and unused credits do not carry over. Yearly seats also get their credits month by month.',
            'Seats renew automatically while your balance covers them, and you can turn that off at any time. Renewals are charged at the price published at that time, and we tell you before a price goes up.',
            'A seat that is not renewed works until its end date. Fees already paid are not refunded, except where the law requires it.',
            'A seat can be given to someone else. Credits already used that month do not start again.',
            'When an employee is disabled, a seat is taken back or the company is suspended, chat and keys stop at once.',
          ],
          'Models can be added or removed. The list in the business portal is the current one. If a model cannot be reached and gives no answer, no credits are used.',
          'AI makes mistakes, so check anything important. Do not pass seats or keys to anyone outside your company or resell them. The usage rules of the provider of the model you choose also apply.',
        ],
      },
      {
        id: 'subscription-payments',
        title: 'Subscription payments',
        body: [
          'If you have no suitable credit card, we can pay for a subscription on your own account from the plans listed at checkout every month. You pay us from your balance first, then we pay the provider.',
          [
            'The monthly price already includes our service fee. Before you pay, we show the monthly price, how much of it is our fee, and the most we pay the provider for you, including any tax the provider charges.',
            'The account must be your own. You sign up and complete any identity check yourself. Your country or region must be on the provider’s official list.',
            'If you cancel before we have paid the provider, the full amount goes back to your balance. Once we have paid the provider, that month is not refunded, except where the law requires it.',
            'If the provider charges less than the most we pay, the difference goes back to your balance under the rule shown when you order.',
            'A month runs from the day we pay the provider. At its end the next month is taken from your balance, and you can turn renewal off at any time. If your balance is too low, we pause and nothing is owed.',
            'If the provider raises its price above what your tier covers, we ask you first and never charge more by ourselves.',
          ],
          'We are an independent service and do not act for Anthropic or OpenAI. The provider decides under its own rules whether an account can be opened and kept. Do not send us passwords, codes, card details or ID documents.',
        ],
      },
      {
        id: 'acceptable-use',
        title: 'Prohibited uses',
        body: [
          'You and your employees must not use our services to:',
          [
            'break the law',
            'attack, scan or break into other people’s systems',
            'send spam or spread malware',
            'infringe other people’s rights',
            'mine cryptocurrency',
            'resell or rent accounts or services to anyone outside your company',
            'get around usage limits or security measures',
            'evade local laws',
            'distil, train or fine-tune other models with this service or model outputs (model distillation)',
            'collect model outputs in bulk with scripts to use as training data',
          ],
          'If we find that outputs are used to distil or train other models, or are collected in bulk, we may suspend the seats involved or the service for the whole account.',
          'Each user is responsible for confirming that VPN use is allowed in the country or region they are in.',
        ],
      },
      {
        id: 'faults',
        title: 'Failed startups and faults',
        body: [
          [
            'If a startup fails and the machine never comes up, we return all the hours used for that attempt.',
            `If a fault on our side disrupts a machine while you are using it, we return the hours used in the current ${windowHours}-hour period. Hours from earlier normal use are not returned.`,
          ],
          'We return hours, not money. This does not affect your rights under the law.',
        ],
      },
      {
        id: 'suspension',
        title: 'Suspension',
        body: [
          'We may suspend your company account or shut down machines if there is a serious breach of these terms, suspected unlawful activity, a reversed payment or a security risk.',
          'When an account is suspended:',
          [
            'Nobody in your company, including administrators, can sign in or use the services.',
            'VPN configurations stop working immediately. After the account is restored, employees need to get new VPN configurations.',
            `Macs in use are disconnected and shut down, and hours are settled under the usual rules: ${minPerStartM1} hours for an M1 and at least ${minPerStart} hours for other models, with nothing deducted for a machine that was not yet ready.`,
            'Your remaining balance and hours are kept, and you can use them once the account is restored.',
            'VPN months you have already paid for keep running during the suspension.',
            `Files are still erased once a machine has been shut down for ${keepDataDays} days.`,
          ],
          'If you have questions about a suspension, email hello@metatreelab.ai.',
          'Administrators can disable an employee account at any time.',
        ],
      },
      {
        id: 'changes',
        title: 'Changes to prices and terms',
        body: [
          'Prices and terms may change. We will tell you before a change takes effect.',
          'Hours you have already bought and VPN months you have already paid for run out under the rules that applied when you bought them.',
        ],
      },
      {
        id: 'liability',
        title: 'Liability',
        body: [
          'To the extent the law allows, our liability for the services is limited.',
          'You are responsible for your backups, your content and how you use the services.',
          'This limit does not affect any right you have under the law that cannot be excluded by contract.',
        ],
      },
      {
        id: 'law-and-contact',
        title: 'Governing law and contact',
        body: [
          'These terms are governed by Australian law.',
          'If you have any questions, email hello@metatreelab.ai.',
        ],
      },
    ],
  },
};

export const privacy: Record<Locale, LegalPage> = {
  zh: {
    title: '隐私政策',
    description: 'Metatree AI Lab 收集哪些资料、怎么使用、交给哪些供应商、保存多久，以及你可以怎样查看、更正和删除。',
    lead: 'Metatree AI Lab 是 Jobpin Pty Ltd（一家澳大利亚公司）提供服务时使用的名称，网站是 metatreelab.ai。这里说明我们怎样处理你的个人资料。联系邮箱：hello@metatreelab.ai。',
    sections: [
      {
        id: 'account',
        title: '注册和登录时收集的资料',
        body: [
          '注册企业账号时，我们收集：',
          [
            '公司名和公司人数。',
            '联系人姓名和邮箱，职位和电话可以不填。',
            '密码。我们只保存加密后的哈希值。',
          ],
          '邮箱验证码 15 分钟内有效，过期后自动清除。',
          '员工账号由企业管理员提供员工的姓名和邮箱，我们把设置密码的链接发到员工邮箱。',
          '登录时，我们记录最近一次登录时间。为了防止撞库，我们还记录登录失败次数，其中账号和来源只保存哈希值，到期自动清除。',
          '你同意服务条款和隐私政策时，我们记录是谁、什么时候、同意了哪一版。',
          '登录凭证存在你的浏览器里，同一个浏览器的各个标签页共用，最多 7 天有效。你退出登录时会删除；到期后不能再用，下次打开企业门户时会清除。',
        ],
      },
      {
        id: 'billing',
        title: '账务资料',
        body: [
          '我们记录充值、扣费、调整和余额流水，以及这些操作发生的时间。',
          '银行卡资料由支付平台直接收取，我们看不到，也不保存卡号。',
          '你使用代付订阅时，我们保存账号邮箱、官方套餐、你选的国家或地区，以及每个月的付款进度。我们用这些替你付官方订阅费，不收集账号密码、验证码、银行卡和证件。',
        ],
      },
      {
        id: 'vpn',
        title: 'VPN 记录',
        body: [
          '我们保存每个人的 VPN 配置和席位，以及网关每月进出的总字节数。',
          '网关不查看、不保存你传输的内容。',
          '网关不记录谁在什么时候连接，也不记录访问了哪些网址。所以我们只有整台网关的流量，没有每个人的流量。',
          '打开 VPN 页面或测速时，你的浏览器会直接向各个国家的 AWS 机房发几个很小的请求来量延迟，AWS 会看到你的 IP 地址。结果只显示在你的页面上，不会发给我们，公司也看不到。',
          '打开这些页面时，我们的服务器会把你的 IP 地址和 VPN 服务器的地址比对一下，用来判断你有没有连着 VPN，不会为此保存。',
        ],
      },
      {
        id: 'cloud-mac',
        title: '云端 Mac 的记录和文件',
        body: [
          '我们记录或保存：',
          [
            '开关机时间、机型、用时和传出的总字节数。',
            '谁开的机，谁在用桌面。',
            '你添加的 SSH 公钥。',
            '同意 Apple 条款的版本和时间。',
            '时区和语言设置。',
            '连接网关记录谁在什么时候连接和断开。SSH 登录失败时，还会记录 IP 地址。',
          ],
          '你在 Mac 里的文件和安装的软件存在你的工作盘上，工作盘是加密存储的。',
          '为了开机、设置密码和排查故障，我们持有每台 Mac 的管理密钥，技术上可以进入。我们只在运行服务、处理你提出的问题、处理安全事件或法律要求时才会进入。',
          'Mac 的登录密码在我们的数据库里加密保存。',
        ],
      },
      {
        id: 'ai',
        title: 'AI 的记录和内容',
        body: [
          '我们记录谁在什么时候用了哪个模型、扣了多少积分，以及密钥最近一次使用时间。密钥只保存哈希值。',
          '你写给 AI 的内容会发给所选模型的供应商来生成回答或图片，供应商按自己的规则处理这些内容。我们不保存提问、回答和图片。',
          '使用 Claude Opus 5.6 和 Claude Fable 5.2 时，Anthropic 会把你写的内容和模型的回答保留 30 天，用于安全检查。被标记为可能违规的，或者法律要求保留的，会留得更久。',
        ],
      },
      {
        id: 'usage',
        title: '公司能看到员工的哪些用量',
        body: [
          '如果你用的是公司开的账号，公司的管理员能看到：',
          [
            'AI：你每天用了哪个模型、几次、多少积分，以及密钥最近一次使用时间。',
            '云端 Mac：你开了哪台、开始和结束时间、扣了多少小时、用了多少流量。',
            'VPN：你有没有席位、有没有领配置。',
          ],
          '管理员看不到，我们也不记录：你访问的网址、VPN 测速结果、你和 AI 的对话、你的文件、电脑画面和键盘输入。',
          '你在企业门户的“我的用量”里能看到同一份数据。',
          '管理员添加和停用账号、分配席位、修改上限时，会留下操作记录。',
          '公司要在开始查看用量之前书面告诉员工。有些地区的法律要求提前通知，由公司负责遵守。',
        ],
      },
      {
        id: 'website',
        title: '网站和后台操作记录',
        body: [
          '你在咨询表单里填写的公司名、姓名、邮箱、电话和留言会保存下来，并发到我们团队的邮箱。',
          '公开页面使用 Google Analytics 统计访问情况，会用到 cookie。企业门户里没有统计代码。',
          '我们的工作人员停用公司账号、调整余额或强制关机时，会留下操作记录和原因。',
        ],
      },
      {
        id: 'use',
        title: '我们怎么使用这些资料',
        body: [
          '我们用这些资料来：',
          [
            '提供服务和结算费用。',
            '发送通知，例如验证码、设置和重置密码的链接，以及用量和到期提醒。',
            '防止滥用。',
            '答复咨询。',
            '遵守法律。',
          ],
          '我们不出售个人资料，也不用你 Mac 里的文件训练 AI。',
        ],
      },
      {
        id: 'providers',
        title: '供应商和资料存放地区',
        body: [
          '我们使用这些供应商：',
          [
            `Amazon Web Services：后端服务器在悉尼；云端 Mac 和工作盘在你选的机房（${macPlaces.zh}）；VPN 网关在你选的地区；部分邮件的排队发送。`,
            'Stripe、Airwallex：收款。',
            'Twilio SendGrid：发送邮件。',
            'OpenAI、Anthropic：生成 AI 的回答和图片。',
            'Google Analytics：公开页面的访问统计。',
            'Cloudflare：域名解析和网站访问。',
            'GitHub Pages：托管公开网页。',
            'Fontshare：公开页面从它那里加载字体，它会看到访问者的 IP 地址。',
          ],
          '因此，你的资料可能存放或传输到澳大利亚以外，包括美国、新加坡、加拿大、德国、爱尔兰，以及你选择的 VPN 地区。',
        ],
      },
      {
        id: 'retention',
        title: '资料保存多久',
        body: [
          [
            `云端 Mac 工作盘：关机后保留 ${keepDataDays} 天，清除前 1 天提醒，之后永久清除。`,
            '专属 VPN 网关和固定 IP：套餐到期后 7 天删除。',
            '邮箱验证码：15 分钟后失效并自动清除。',
            '重置密码链接：24 小时内有效。新员工设置密码的链接：7 天内有效。都只能用一次。',
            'AI、云端 Mac 和 VPN 的使用明细，以及管理员的操作记录：12 个月。之后只留每人每月的合计；云端 Mac 的扣费记录会留下，但不再写是谁用的。',
          ],
          '账号、账务流水、我们工作人员的操作记录和咨询内容，系统目前不会自动删除。我们在提供服务、处理账务和履行法律义务所需的期间内保存。',
          '你可以写信要求删除。法律要求保留的资料（例如账务记录）除外。',
        ],
      },
      {
        id: 'rights',
        title: '你的权利和投诉',
        body: [
          '你可以要求查看、更正或删除你的个人资料，也可以向我们投诉。请写信到 hello@metatreelab.ai。',
          '如果你是员工，也可以先找自己公司的管理员。',
          '对我们的答复不满意，可以向澳大利亚信息专员办公室（OAIC）投诉。',
          '如果你所在地区的法律赋予你其他权利，这些权利同样有效。',
        ],
      },
      {
        id: 'security',
        title: '安全措施',
        body: [
          [
            '数据传输加密。',
            '密码以哈希形式保存。',
            '工作盘加密。',
            'VPN 和 Mac 权限每人单独分配，撤销后立即断开。',
          ],
          '没有哪种安全方法是绝对安全的。如果发生可能造成严重伤害的资料泄露，我们会按澳大利亚法律通知受影响的人和 OAIC。',
        ],
      },
      {
        id: 'age',
        title: '年龄限制',
        body: [
          '我们的服务面向企业，不面向 18 岁以下的人。',
        ],
      },
    ],
  },
  en: {
    title: 'Privacy Policy',
    description: 'What Metatree AI Lab collects, how we use it, which providers handle it, how long we keep it, and how to access, correct or delete it.',
    lead: 'Metatree AI Lab is the name under which Jobpin Pty Ltd, an Australian company, provides services at metatreelab.ai. This policy explains how we handle your personal information. You can contact us at hello@metatreelab.ai.',
    sections: [
      {
        id: 'account',
        title: 'Registration and sign-in information',
        body: [
          'When you register a business account, we collect:',
          [
            'your company name and company size',
            'the contact person’s name and email address, with job title and phone number optional',
            'your password, which we store only as a cryptographic hash',
          ],
          'Email verification codes are valid for 15 minutes and are then cleared automatically.',
          'For employee accounts, your company administrator gives us each employee’s name and email address, and we email the employee a link to set a password.',
          'When you sign in, we record the time of your latest sign-in. To guard against credential stuffing, we also count failed sign-ins. For this we store the account and source only as hashes, and they are cleared automatically when they expire.',
          'When you agree to the terms of service and the privacy policy, we record who agreed, when, and to which version.',
          'Your sign-in token is kept in your browser, shared by its tabs, and is valid for up to 7 days. It is removed when you sign out. Once it expires it no longer works, and it is cleared the next time you open the business portal.',
        ],
      },
      {
        id: 'billing',
        title: 'Billing information',
        body: [
          'We record top-ups, charges, adjustments and balance transactions, and when each one happened.',
          'The payment provider collects your card details directly. We cannot see them and do not store card numbers.',
          'If you use subscription payments, we keep the email of the account, the official plan, the country or region you chose and the progress of each month’s payment. We use them to pay the official subscription for you. We do not collect account passwords, codes, card details or ID documents.',
        ],
      },
      {
        id: 'vpn',
        title: 'VPN records',
        body: [
          'We keep each person’s VPN configuration and seat, and the total bytes going in and out of each gateway each month.',
          'Our gateways do not inspect or store the content you send.',
          'The gateway does not record who connects when, or which addresses are visited. We therefore only have the traffic of the gateway as a whole, not of each person.',
          'When you open the VPN page or run a speed test, your browser sends a few very small requests straight to AWS data centres in each country to measure the delay, and AWS sees your IP address. The result is shown only on your page. It is not sent to us, and your company cannot see it.',
          'When you open these pages, our server compares your IP address with those of the VPN servers to tell whether you are connected to the VPN. It does not keep the address for this.',
        ],
      },
      {
        id: 'cloud-mac',
        title: 'Cloud Mac records and files',
        body: [
          'We record or keep:',
          [
            'startup and shutdown times, model, time used and total bytes sent out',
            'who started the machine and who is using the desktop',
            'the SSH public keys you add',
            'the version of Apple’s terms you agreed to, and when',
            'time zone and language settings',
            'connection gateway records of who connected and disconnected and when, plus the IP address when an SSH sign-in fails',
          ],
          'Your files and installed software on the Mac are stored on your work disk, which is encrypted.',
          'We hold an administration key for each Mac so that we can start it, set passwords and troubleshoot faults, which means we are technically able to get into it. We only do so to run the service, to deal with a problem you raise, to respond to a security incident or when the law requires it.',
          'Mac login passwords are stored encrypted in our database.',
        ],
      },
      {
        id: 'ai',
        title: 'AI records and content',
        body: [
          'We record who used which model and when, the credits used, and when a key was last used. Keys are stored only as hashes.',
          'What you write to the AI is sent to the provider of the model you choose, which generates the answer or image and handles that content under its own rules. We do not keep questions, answers or images.',
          'With Claude Opus 5.6 and Claude Fable 5.2, Anthropic keeps what you write and the model’s answers for 30 days for safety checks. It keeps them longer if they are flagged as a possible breach of its rules or if the law requires it.',
        ],
      },
      {
        id: 'usage',
        title: 'What a company can see about its employees',
        body: [
          'If your company opened your account, its administrators can see:',
          [
            'AI: the models you used each day, the number of requests and credits, and when a key was last used.',
            'Cloud Mac: which Mac you started, when it started and ended, the hours taken and the data used.',
            'VPN: whether you have a seat and have collected your configuration.',
          ],
          'Administrators cannot see, and we do not record: the addresses you visit, your VPN speed test results, your conversations with the AI, your files, your screen or what you type.',
          'You can see the same information under “My usage” in the business portal.',
          'When administrators add or disable accounts, assign seats or change limits, a record is kept.',
          'The company must tell its employees in writing before it starts to look at usage. Some places require notice in advance, and the company is responsible for complying.',
        ],
      },
      {
        id: 'website',
        title: 'Website information and staff action records',
        body: [
          'The company name, your name, email address, phone number and message you enter in our enquiry form are saved and emailed to our team.',
          'Our public pages use Google Analytics, which uses cookies, to measure visits. The business portal has no analytics code.',
          'When our staff suspend a company, adjust a balance or force a shutdown, we record the action and the reason.',
        ],
      },
      {
        id: 'use',
        title: 'How we use your information',
        body: [
          'We use it to:',
          [
            'provide the services and bill for them',
            'send notices, such as verification codes, links to set or reset a password, and usage and expiry reminders',
            'prevent abuse',
            'answer enquiries',
            'comply with the law',
          ],
          'We do not sell personal information, and we do not use the files on your Mac to train AI.',
        ],
      },
      {
        id: 'providers',
        title: 'Providers and where information goes',
        body: [
          'We use these providers:',
          [
            `Amazon Web Services: our back-end servers in Sydney; cloud Macs and work disks in the location you choose (${macPlaces.en}); VPN gateways in the region you choose; and queuing of some emails`,
            'Stripe and Airwallex: payments',
            'Twilio SendGrid: sending email',
            'OpenAI and Anthropic: generating AI answers and images',
            'Google Analytics: visit statistics for public pages',
            'Cloudflare: domain name resolution and website access',
            'GitHub Pages: hosting our public web pages',
            'Fontshare: our public pages load fonts from it, so it sees visitors’ IP addresses',
          ],
          'This means your information may be stored in or sent to places outside Australia, including the United States, Singapore, Canada, Germany, Ireland and the VPN region you choose.',
        ],
      },
      {
        id: 'retention',
        title: 'How long we keep information',
        body: [
          [
            `Cloud Mac work disk: kept for ${keepDataDays} days after shutdown, with a reminder 1 day before, then permanently erased.`,
            'Dedicated VPN gateway and fixed IP address: deleted 7 days after the plan expires.',
            'Email verification codes: expire after 15 minutes and are cleared automatically.',
            'Password reset links: valid for 24 hours. Links for new employees to set a password: valid for 7 days. Each works once.',
            'Details of AI, cloud Mac and VPN use, and records of what administrators changed: 12 months. After that only monthly totals per person remain. Cloud Mac charges are kept, but no longer say who used the Mac.',
          ],
          'Our system does not currently delete accounts, billing transactions, records of our own staff’s actions or enquiries automatically. We keep them for as long as we need to provide the services, handle accounts and meet our legal obligations.',
          'You can write to us to ask for deletion, except for information the law requires us to keep, such as financial records.',
        ],
      },
      {
        id: 'rights',
        title: 'Your rights and complaints',
        body: [
          'You can ask to see, correct or delete your personal information, or make a complaint, by emailing hello@metatreelab.ai.',
          'If you are an employee, you can also go to your company administrator first.',
          'If you are not satisfied with our response, you can complain to the Office of the Australian Information Commissioner (OAIC).',
          'If the law where you are gives you other rights, those rights also apply.',
        ],
      },
      {
        id: 'security',
        title: 'Security',
        body: [
          [
            'Data is encrypted in transit.',
            'Passwords are stored as hashes.',
            'Work disks are encrypted.',
            'VPN and Mac access is granted to each person separately, and is cut off as soon as it is revoked.',
          ],
          'No security method is completely secure. If a data breach is likely to cause serious harm, we will notify the people affected and the OAIC as Australian law requires.',
        ],
      },
      {
        id: 'age',
        title: 'Age',
        body: [
          'Our services are for businesses and are not intended for anyone under 18.',
        ],
      },
    ],
  },
};
