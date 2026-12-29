import type { Locale } from '../config/site';
import { aiPlans, aiPriceFrom, aiRules, prepayment, prices } from './enterprise';
import type { PageCopy } from './enterprise-pages';

const count = (value: number, decimals = 0) => value.toLocaleString('en', { minimumFractionDigits: decimals });

export const aiPage: Record<Locale, PageCopy> = {
  zh: {
    title: '企业 AI 会员：按席位给员工开通 AI',
    description: '给公司员工开通 AI 对话和图片生成：一人一个席位，每月有自己的积分，管理员可以设上限、看用量、随时收回。聊天内容公司看不到。注册充值后，在后台自己开通。',
    lead: '有人自己掏钱买 AI，有人到现在还没用上，老板问一句“这个月到底用了多少”，全场安静。企业 AI 会员按席位开通，一人一个，谁在用、用了多少，管理员心里有数，聊了什么则看不到。',
    audience: {
      title: '适合谁',
      items: [
        { title: '想让员工名正言顺用 AI 的公司', text: '公司出钱买席位（一个席位给一位员工用），员工在浏览器里登录企业门户就能对话。' },
        { title: '用量差别很大的团队', text: '偶尔问两句的和整天泡在里面的，可以分别买不同的档。就像手机套餐，没必要全员办最贵的。' },
        { title: '要做图的同事', text: '选含图片的档位，对话之外还能生成图片。Starter 不含图片，别买错啦。' },
        { title: '要管预算的人', text: '钱先充到企业余额再扣，还能给每个人设每月积分上限，账单不会半夜偷偷长大。' },
      ],
    },
    compare: {
      title: '四个档位怎么选',
      intro: '价格都按一个席位算。年付按澳元一次付清。',
      columns: aiPlans.map(plan => plan.name),
      rows: [
        { name: '月付', cells: aiPlans.map(plan => prices(plan.month, true)) },
        { name: '年付', cells: aiPlans.map(plan => `A$${count(plan.yearAud, 2)}`) },
        { name: '每月积分', cells: aiPlans.map(plan => count(plan.credits)) },
        { name: '每月图片', cells: aiPlans.map(plan => plan.images ? String(plan.images) : '不含') },
      ],
    },
    steps: {
      title: '怎么开通',
      intro: '全程自己在网上办，价格先看清楚再充钱，心里踏实。',
      items: [
        { title: '注册公司账号', text: '填邮箱、公司名和密码就行，注册完直接进后台。' },
        { title: '充值', text: prepayment.zh },
        { title: '选档位和付款周期', text: '在「AI 会员」页选好档位和席位数。可以月付，也可以一次付一年。' },
        { title: '把席位分给员工', text: '管理员分好席位，员工登录企业门户就能开聊。' },
      ],
    },
    manage: {
      title: '管理员能做什么，看到什么',
      intro: '该管的管得住，不该看的看不到。这条线先划清楚，大家用着都自在。',
      items: [
        { title: '分席位、换人', text: '席位可以从一位员工换给另一位。换完前一位马上不能用，这个月已经用掉的积分跟着席位走，不会重新算。' },
        { title: '设每月积分上限', text: `可以给每个人设上限，到了就停。用量到 ${aiRules.alertPercents.join('% 和 ')}% 时，管理员和本人都会收到邮件，不至于用到一半才发现没了。` },
        { title: '停用马上生效', text: '停用员工、收回席位或停用公司后，对话和密钥立即失效。' },
        { title: '看用量', text: '每个人每天用了哪个模型、几次、多少积分，密钥最近什么时候用过。公司同时用我们的云端 Mac 或 VPN 的话，还能看到谁用了多久 Mac、谁有 VPN 席位、有没有领配置。' },
        { title: '汇总和留底', text: `可以按员工、服务、日期汇总并导出 CSV，也能查谁改过账号、席位和上限。明细保留 ${aiRules.keepMonths} 个月，之后只留每人每月的合计。` },
        { title: '看不到的部分', text: '员工和 AI 聊了什么、生成了什么图片、访问了哪些网址、文件、电脑画面和键盘输入，公司看不到，我们也不记录。' },
      ],
    },
    pricing: {
      title: '价格',
      intro: `按席位买，Starter 每席位每月 ${aiPriceFrom} 起。四档的差别在每月积分、能用的模型和图片张数。月付、年付都行，年付是一次付一年的钱，积分仍然每月发一次。${prepayment.zh}`,
    },
    faq: {
      title: '常见问题',
      items: [
        { q: '员工会不会觉得被监视？', a: '公司看到的是用量，比如哪天用了哪个模型、几次、多少积分，看不到聊天内容。员工自己也能看到公司能看到的同一份数据，没有藏着的另一本账。开始看用量之前，公司要先书面告诉员工；有些地方的法律要求提前通知，具体请问你们自己的律师。' },
        { q: '公司能不能看我和 AI 聊了什么？', a: '不能。对话内容不保存，关掉页面就没了。所以有用的回答记得自己存一份，别指望回头再翻。' },
        { q: '我输入的内容会发给谁？', a: '你的提问会发给所选模型的供应商，由它来生成回答。公司看不到，不代表内容没出过门，敏感信息能不能发，先按你们公司的规定来。' },
        { q: '积分怎么扣？用完了怎么办？', a: '按用了哪个模型、写了多少字扣，对话越长每次扣得越多，换个话题就新开一个对话吧。当月不够用可以升级，补差价后马上生效；不升级就等下个月的积分。没用完的不结转。' },
        { q: '员工离职了怎么办？', a: '停用账号或收回席位，对话和密钥立即失效。席位可以换给新同事，不过这个月已经用掉的积分不会补回来。' },
        { q: '能不能升级或降级？', a: '升级随时可以，补差价，马上生效，到期日不变。降级不能直接改：先关掉续费，等到期后再买低一档。' },
        { q: '能退款吗？', a: '已经付的席位费不退，法律另有规定的除外。不想续了就关掉自动续费，席位照常用到到期日。' },
        { q: '忘了续费或余额不够会欠费吗？', a: '不会。到期前余额够就自动续费，这个开关随时可以关。余额不够就不开通、不续费。' },
        { q: '能不能在自己的编程工具或程序里用？', a: '可以。员工在企业门户里新建自己的密钥，填进编程工具就能用，用掉的积分算在自己的席位上。' },
        { q: '为什么有的模型我用不了？', a: '先看档位，不同档能用的模型不一样。能用哪些以本页的列表为准，列表会增减。员工在哪个国家或地区也有影响，拿不准就先问我们，再买席位。如果只是一时连不上，页面会提示，不扣积分；人多时稍等再试。语音和视频目前没有开放。' },
      ],
    },
    cta: {
      title: '先开一个席位试试',
      text: '注册不用等审核，进后台看清楚价格，再决定买几个席位。',
    },
  },
  en: {
    title: 'AI Membership for Business, One Seat per Employee',
    description: 'AI chat and image generation for your staff. Each seat has its own monthly credits, and admins can set limits, see usage and take seats back. Your company cannot read the chats.',
    lead: 'One person pays for AI out of their own pocket, another has never had access, and nobody can say how much the team used this month. With AI membership, each person gets a seat. Your admin can see who uses it and how much, but not what they said.',
    audience: {
      title: 'Who it is for',
      items: [
        { title: 'Companies giving staff AI properly', text: 'The company buys seats (one seat for one employee), and staff sign in to the business portal in their browser to chat.' },
        { title: 'Teams with uneven usage', text: 'Give occasional users and all-day users different plans. As with phone plans, not everyone needs the biggest one.' },
        { title: 'People who make images', text: 'Pick a plan that includes images to generate them as well as chat. Starter does not include images.' },
        { title: 'Whoever watches the budget', text: 'Money goes into your business balance before anything is charged, and each person can have a monthly credit limit. No bill quietly growing overnight.' },
      ],
    },
    compare: {
      title: 'The four plans',
      intro: 'Prices are for one seat. A yearly plan is paid up front in Australian dollars.',
      columns: aiPlans.map(plan => plan.name),
      rows: [
        { name: 'Monthly', cells: aiPlans.map(plan => prices(plan.month, true)) },
        { name: 'Yearly', cells: aiPlans.map(plan => `A$${count(plan.yearAud, 2)}`) },
        { name: 'Credits a month', cells: aiPlans.map(plan => count(plan.credits)) },
        { name: 'Images a month', cells: aiPlans.map(plan => plan.images ? String(plan.images) : 'None') },
      ],
    },
    steps: {
      title: 'Getting set up',
      intro: 'You do it all online, and you see every price before you put any money in.',
      items: [
        { title: 'Create a company account', text: 'An email address, your company name and a password. You go straight into the portal.' },
        { title: 'Top up', text: prepayment.en },
        { title: 'Pick plans and billing', text: 'Choose a plan and the number of seats on the AI membership page. Pay monthly or a year at a time.' },
        { title: 'Hand out the seats', text: 'Your admin assigns seats, and staff sign in to the business portal and start chatting.' },
      ],
    },
    manage: {
      title: 'What your admin can do and see',
      intro: 'Control what needs controlling, and leave private things private. It is easier for everyone when that line is clear.',
      items: [
        { title: 'Assign and swap seats', text: 'A seat can move from one employee to another. The previous person loses access straight away, and credits already used this month stay with the seat without resetting.' },
        { title: 'Set monthly limits', text: `Give each person a monthly credit limit, and usage stops when they reach it. At ${aiRules.alertPercents.join('% and ')}%, both the admin and that person get an email, so running out is not a surprise.` },
        { title: 'Access ends immediately', text: 'Deactivate an employee, take back a seat or deactivate the company, and chat and keys stop working at once.' },
        { title: 'See usage', text: 'Which model each person used each day, how many times and how many credits, plus when a key was last used. If you also use our cloud Macs or VPN, you can see who used a Mac and for how long, who has a VPN seat and whether they collected their setup.' },
        { title: 'Totals and records', text: `Total by employee, service or date, export to CSV, and check who changed accounts, seats and limits. Detail is kept for ${aiRules.keepMonths} months, then only monthly totals per person.` },
        { title: 'What stays unseen', text: 'What staff said to the AI, images they made, websites they visited, their files, screens and keystrokes: your company cannot see any of it, and we do not record it.' },
      ],
    },
    pricing: {
      title: 'Pricing',
      intro: `Priced per seat, with Starter from ${aiPriceFrom} per seat per month. The four plans differ in monthly credits, available models and number of images. Pay monthly or yearly: a yearly plan is paid up front, and credits still arrive each month. ${prepayment.en}`,
    },
    faq: {
      title: 'Common questions',
      items: [
        { q: 'Will staff feel they are being watched?', a: 'The company sees usage, such as which model was used on which day, how often and how many credits. It cannot see chats. Staff can view the same data about themselves that the company can. Before looking at usage, the company needs to tell staff in writing. Some places require notice by law, so check with your own lawyer.' },
        { q: 'Can my company read what I ask the AI?', a: 'No. Chats are not saved and are gone when you close the page, so keep your own copy of any answer you want.' },
        { q: 'Who receives what I type?', a: 'Your prompts go to the provider of the model you choose so it can write the answer. Your company not seeing them does not mean they stay with you, so follow your company’s rules on sensitive information.' },
        { q: 'How are credits used, and what if I run out?', a: 'It depends on the model and how much text is written. Longer chats cost more each time, so start a new one for a new topic. If this month’s credits are not enough, upgrade by paying the difference, effective immediately, or wait for next month’s. Unused credits do not roll over.' },
        { q: 'What happens when an employee leaves?', a: 'Deactivate the account or take back the seat, and chat and keys stop at once. You can give the seat to someone new, though credits already used this month are not restored.' },
        { q: 'Can we upgrade or downgrade?', a: 'Upgrade any time by paying the difference. It applies immediately and the expiry date stays the same. There is no direct downgrade: switch off renewal, then buy the lower plan after expiry.' },
        { q: 'Can we get a refund?', a: 'Seat fees already paid are not refunded, except where the law requires it. If you do not want to continue, switch off automatic renewal and the seat keeps working until it expires.' },
        { q: 'Can we end up owing money?', a: 'No. A plan renews automatically if your balance covers it before expiry, and you can switch that off at any time. If the balance is short, nothing is started or renewed.' },
        { q: 'Can I use it in my own coding tool or program?', a: 'Yes. Create your own key in the business portal and add it to your tool. The credits it uses come from your own seat.' },
        { q: 'Why can’t I use a particular model?', a: 'Check your plan first, as each one includes different models. The list on this page is current and can change. The country or region your staff are in also matters, so ask us before you buy seats if you are unsure. If a model is briefly unreachable, you will see a message and no credits are used. At busy times, try again shortly. Voice and video are not available.' },
      ],
    },
    cta: {
      title: 'Start with one seat',
      text: 'There is no approval to wait for. Sign up, check the prices in the portal, then decide how many seats to buy.',
    },
  },
};
