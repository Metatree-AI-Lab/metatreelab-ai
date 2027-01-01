import type { Locale } from '../config/site.ts';
import { LIGHT_VPN_TRAFFIC_GB, lightPrice, sharedPrice, sharedVpnCountries } from './enterprise.ts';
import { HIDDIFY_MIXED_PORT, hiddifyCommands, type HiddifyPlatform } from './hiddify.ts';

export interface CodeBlock {
  label: string;
  hint?: string;
  code: string;
}

export interface PlatformGuide {
  id: HiddifyPlatform;
  tab: string;
  title: string;
  badge: string;
  downloadLabel: string;
  altStoreLabel?: string;
  steps: string[];
  callout?: {
    tone: 'warn' | 'info';
    title: string;
    paragraphs: string[];
    methods?: { title: string; text: string; code?: CodeBlock }[];
  };
}

export interface ShellGuide {
  id: 'unix' | 'powershell' | 'cmd';
  tab: string;
  intro: string;
  blocks: CodeBlock[];
}

export interface HiddifyGuideCopy {
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  lead: string;
  planSummary: string;
  portalCta: string;
  vpnOverviewCta: string;
  copyLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
  navAria: string;
  sections: { id: string; label: string }[];
  module1: {
    title: string;
    intro: string;
    platformAria: string;
    platforms: PlatformGuide[];
    importTitle: string;
    importIntro: string;
    importSteps: { title: string; text: string }[];
    portalRule: string;
  };
  module2: {
    title: string;
    intro: string;
    items: {
      title: string;
      subtitle: string;
      options: { name: string; tag?: string; text: string }[];
      note?: string;
    }[];
    conflictTitle: string;
    conflictText: string;
  };
  module3: {
    title: string;
    intro: string;
    whyTitle: string;
    whyText: string;
    methodA: {
      badge: string;
      title: string;
      intro: string;
      pathLabel: string;
      pathValue: string;
      platforms: { title: string; text: string }[];
    };
    methodB: {
      badge: string;
      title: string;
      intro: string;
      portTipTitle: string;
      portTipText: string;
      shellAria: string;
      shells: ShellGuide[];
    };
    verifyTitle: string;
    verifyIntro: string;
    checks: {
      title: string;
      code: string;
      expect: string;
    }[];
  };
  module4: {
    title: string;
    intro: string;
    disclaimerTitle: string;
    disclaimerText: string;
    prepTitle: string;
    prepIntro: string;
    prepItems: { title: string; text: string }[];
    troubleshootTitle: string;
    troubleshootIntro: string;
    troubleshootSteps: { symptom: string; action: string; detail: string }[];
  };
  footerCta: {
    title: string;
    text: string;
    primary: string;
    secondary: string;
  };
}

export const hiddifyGuideCopy: Record<Locale, HiddifyGuideCopy> = {
  zh: {
    metaTitle: 'Hiddify 客户端配置、终端代理与出差排障指引',
    metaDescription:
      'Metatree VPN 官方 Hiddify 完整配置手册：覆盖 macOS（含无苹果签名弹窗处理）、Windows、iOS、Android 安装导入，Claude Code / OpenCode / Codex 终端代理配置，以及前往网络受限地区前的准备与 5 步排障。',
    eyebrow: 'Metatree VPN 使用手册',
    h1: 'Hiddify 客户端配置与终端代理指引',
    lead: '涵盖电脑与手机安装、导入各国家 VLESS 节点、让 Claude Code / OpenCode / Codex 等终端工具正常联网，以及偶尔去中国或网络受限环境时的出发前准备与实战排障。',
    planSummary: `共享 VPN 覆盖 4 个国家：${sharedVpnCountries.zh}。个人版 / 团队版（${sharedPrice}／月）4 个共享区域同时可用、随时切换，不设单人流量上限；轻量版（${lightPrice}／月，每付费月 ${LIGHT_VPN_TRAFFIC_GB} GB 流量）为单国节点，续费时可更换国家。`,
    portalCta: '打开客户后台获取节点',
    vpnOverviewCta: '查看 VPN 套餐',
    copyLabel: '复制',
    copiedLabel: '已复制',
    copyFailedLabel: '请手动选中复制',
    navAria: '指引目录',
    sections: [
      { id: 'install', label: '1. 下载与导入' },
      { id: 'settings', label: '2. 关键设置' },
      { id: 'terminal', label: '3. 终端工具代理' },
      { id: 'travel', label: '4. 出国 / 回国排障' },
    ],
    module1: {
      title: '一、下载安装与导入配置',
      intro: '先按你的设备安装 Hiddify，再直接从 Metatree 客户后台扫码或复制各国家的 VLESS 链接导入。无需订阅链接，也不会泄露给他人。',
      platformAria: '选择设备平台',
      platforms: [
        {
          id: 'mac',
          tab: 'macOS',
          title: 'macOS 安装（Apple Silicon / Intel）',
          badge: 'Hiddify 6 Beta · DMG 直装',
          downloadLabel: '下载 Hiddify macOS 安装包（DMG）',
          altStoreLabel: 'Apple Silicon 也可在 Mac App Store 安装',
          steps: [
            '点击上方按钮下载 Hiddify-MacOS.dmg，双击打开后将 Hiddify 拖入「应用程序（Applications）」文件夹。',
            '首次启动如遇到 macOS 安全拦截弹窗，按下方两种方式任选其一放行即可。',
            '如果你使用的是 Apple Silicon（M1 / M2 / M3 / M4）芯片 Mac，也可以用海外 Apple ID 直接在 Mac App Store 安装官方签名版，无需手动放行。',
          ],
          callout: {
            tone: 'warn',
            title: 'macOS 提示「无法验证开发者」或「已损坏，无法打开」怎么办？',
            paragraphs: [
              '原因说明：官网直下版与 Beta 版（DMG / PKG）未做 Apple 公证签名，macOS Gatekeeper（系统安全守门人）会自动拦截。这是正常现象，并非病毒。',
            ],
            methods: [
              {
                title: '方式一：图形界面放行（推荐先试）',
                text: '在「应用程序」里右键点击 Hiddify → 选「打开」；若仍被拦截，打开「系统设置 → 隐私与安全性」，拉到页面最底部，点击「仍要打开（Open Anyway）」并输入开机密码。',
              },
              {
                title: '方式二：提示「已损坏，无法打开」时，终端一行解除隔离属性',
                text: '先把 Hiddify 拖进「应用程序」文件夹，然后打开「终端（Terminal）」粘贴并运行下方命令，即可正常打开：',
                code: {
                  label: '解除 macOS 隔离属性（Gatekeeper）',
                  code: hiddifyCommands.macGatekeeper,
                },
              },
            ],
          },
        },
        {
          id: 'windows',
          tab: 'Windows',
          title: 'Windows 安装（64 位）',
          badge: 'Hiddify 6 Beta · EXE 安装包',
          downloadLabel: '下载 Hiddify Windows 安装包（x64）',
          steps: [
            '点击上方按钮下载 Hiddify-Windows-Setup-x64.exe，双击完成安装。',
            '若 Windows Defender 弹出「已保护你的电脑」，点「更多信息 → 仍要运行」。',
            '需要让 Claude Code / OpenCode / Codex 等终端工具自动走 VPN 时，请先彻底退出 Hiddify，再右键 Hiddify 图标选「以管理员身份运行」，随后开启 VPN（TUN）模式。',
          ],
        },
        {
          id: 'ios',
          tab: 'iPhone / iPad',
          title: 'iPhone / iPad 安装',
          badge: 'App Store 官方版',
          downloadLabel: '前往 App Store 获取 Hiddify',
          steps: [
            '在 App Store 切换为海外 Apple ID（如澳洲、美国、新加坡或日本区账号）。',
            '点击上方按钮或在 App Store 搜索「Hiddify」并安装。',
            '首次连接时，iOS 会弹出「允许添加 VPN 配置」，请点「允许」并验证面容 ID 或锁屏密码。',
          ],
          callout: {
            tone: 'warn',
            title: '重要提醒：需要海外 Apple ID',
            paragraphs: [
              '中国大陆区 App Store 搜不到 Hiddify。请使用澳洲、美国、日本或新加坡等海外区 Apple ID 登录 App Store 下载。如果准备出差去中国大陆，请务必在出发前完成安装。',
            ],
          },
        },
        {
          id: 'android',
          tab: 'Android',
          title: 'Android 安装（arm64）',
          badge: 'Hiddify 6 Beta · APK 直装',
          downloadLabel: '下载 Hiddify Android 安装包（APK）',
          steps: [
            '点击上方按钮直接下载 Hiddify-Android-arm64.apk，无需 Google Play 商店。',
            '下载完成后点击安装包，按系统提示允许浏览器「安装未知应用」即可完成安装。',
            '首次连接时，点击确认允许 Hiddify 建立本地 VPN 连接。',
          ],
        },
      ],
      importTitle: '从 Metatree 客户后台导入 VLESS 节点',
      importIntro: '客户后台会直接为你展示每个国家的 VLESS 二维码与 vless:// 链接，按下面 4 步即可连上：',
      importSteps: [
        {
          title: '打开客户后台 VPN 页面',
          text: '登录 Metatree 客户后台进入「VPN」，即可看到你账号对应的各国家 VLESS 二维码和 vless:// 链接（直接导入即可，无需订阅链接）。',
        },
        {
          title: '扫码或从剪贴板导入',
          text: '打开 Hiddify → 点击右上角或中央的「+（添加配置）」。手机端直接选「扫一扫」扫后台二维码；电脑端或当前手机点后台的「复制链接」，再在 Hiddify 里选「从剪贴板添加」。',
        },
        {
          title: '把 4 个国家全部导入备用',
          text: `如果你开通的是 4 国套餐（个人版 / 团队版），建议一次性把${sharedVpnCountries.zh} 4 个国家的节点都导入 Hiddify，方便遇到波动时一键切换。轻量版用户导入你所选的那 1 个国家即可。`,
        },
        {
          title: '点击连接并测延迟选最快节点',
          text: '回到 Hiddify 首页，点击中间的大连接按钮并同意系统 VPN 权限；连上后点节点列表里的测延迟图标，切换到毫秒数最低的国家。',
        },
      ],
      portalRule: '安全提醒：后台里的 VLESS 二维码和链接仅限本人设备使用，切勿转发到群聊。若不慎泄露或更换设备，可在后台点「重新生成」，旧配置会立即失效。',
    },
    module2: {
      title: '二、Hiddify 关键设置说明',
      intro: '平时最常遇到「浏览器能开网页、终端却连不上」或「某些网站打不开」，九成都是下面两项开关没选对。',
      items: [
        {
          title: 'Service Mode（代理模式）',
          subtitle: '设置路径：Settings → Config Options → Service Mode',
          options: [
            {
              name: 'System Proxy（系统代理）',
              text: '默认模式。只接管会读取系统代理的浏览器（如 Chrome、Safari），终端命令行工具和部分桌面 App 不会走它。',
            },
            {
              name: 'VPN（TUN Mode 虚拟网卡模式）',
              tag: '推荐 · 终端工具必选',
              text: '在系统底层创建一张虚拟网卡，全局接管整机网络流量——包括终端里的 Claude Code、OpenCode、Codex、git 和 curl，最省心。',
            },
          ],
        },
        {
          title: 'Region（分流地区）',
          subtitle: '设置路径：Settings → Config Options → Region',
          options: [
            {
              name: 'China（国内直连分流）',
              text: '适合日常使用：微信、国内网站和银行 App 直连不绕路，海外网站和 AI 服务走 VPN。',
            },
            {
              name: 'Other（全局走 VPN）',
              tag: '排障首选',
              text: '所有流量全部走 VPN，不做分流判断。只要遇到海外网站打不开、API 超时或 DNS 污染，立刻切到这项重连。',
            },
          ],
        },
      ],
      conflictTitle: '切勿同时运行其他代理或 VPN 软件',
      conflictText:
        '使用 Hiddify 时，请完全关闭并退出 Clash、Surge、Shadowrocket、V2Ray、公司内网 VPN 等其他代理工具。多个工具同时开启会争抢本地端口、DNS 解析和虚拟网卡路由，导致看似已连接却完全断网或报地区错误。',
    },
    module3: {
      title: '三、Terminal 终端应用专项配置（Claude Code / OpenCode / Codex / Git / curl）',
      intro: '很多同学连上 VPN 后发现 Chrome 能正常打开 Claude、ChatGPT 和 GitHub，但一进终端跑 claude、opencode、codex、git pull 或 curl 就一直卡住、超时或报 Connection error。',
      whyTitle: '为什么浏览器能通，终端却超时？',
      whyText:
        '因为桌面端 Hiddify 默认走的是 System Proxy（系统代理），浏览器会自动遵循系统代理，但绝大多数终端 CLI 工具（Claude Code、OpenCode、Codex、Node.js 脚本、curl、git）默认直连网络，不会自动读取系统代理。下面两种方法任选一种即可彻底解决：',
      methodA: {
        badge: '方法 A · 推荐，最省心',
        title: '开启 VPN（TUN Mode）全局接管',
        intro: '开启后系统所有流量统一走虚拟网卡，终端工具无需配置任何环境变量，开箱即用。',
        pathLabel: '操作路径',
        pathValue: 'Hiddify → Settings → Config Options → Service Mode → 选择 VPN',
        platforms: [
          {
            title: 'macOS 注意事项',
            text: '首次切换到 VPN（TUN）模式时，macOS 会弹出系统授权窗口要求输入开机密码，以安装系统网络服务与虚拟网卡。输入密码并重新连接后，终端里的 Claude Code、OpenCode、Codex、git 全部自动走代理。',
          },
          {
            title: 'Windows 注意事项',
            text: 'Windows 创建虚拟网卡需要管理员权限。务必先彻底退出 Hiddify（含右下角托盘图标），右键 Hiddify 图标选「以管理员身份运行」，再将 Service Mode 切换为 VPN 并重连。',
          },
        ],
      },
      methodB: {
        badge: '方法 B · 不开 TUN 或个别 CLI 仍直连时',
        title: '配置终端代理环境变量（HTTP_PROXY / HTTPS_PROXY）',
        intro: '如果公司电脑限制无法开启 TUN 虚拟网卡，或个别 Node / CLI 工具在 TUN 模式下仍走直连，可以在终端中显式指向 Hiddify 的本地混合代理端口。',
        portTipTitle: `先核对本地端口（默认 ${HIDDIFY_MIXED_PORT}）`,
        portTipText: `打开 Hiddify → Settings → Config Options → Inbound，查看 Mixed Port 显示的端口号（桌面端默认通常是 ${HIDDIFY_MIXED_PORT}，请以你客户端实际显示的数字为准）。如果你开了 VPN（TUN）模式但仍想保留本地端口给命令行调用，请同时勾选 Keep open in VPN mode。`,
        shellAria: '选择终端类型',
        shells: [
          {
            id: 'unix',
            tab: 'macOS / Linux（zsh / bash）',
            intro: '临时测试可直接运行第一段命令（仅当前窗口生效）；经常使用建议把第二段 proxy_on / proxy_off 函数写进 ~/.zshrc（bash 用户写 ~/.bashrc），用时一行开启、不用时一行关闭。',
            blocks: [
              {
                label: '方式 1：当前终端窗口临时生效',
                hint: '关闭终端窗口后自动失效；如你的端口不是 12334，请替换端口号。',
                code: hiddifyCommands.unixSession,
              },
              {
                label: '方式 2：写入 ~/.zshrc（或 ~/.bashrc）的快捷开关函数',
                hint: '复制到 ~/.zshrc 文件末尾保存后，执行下方的加载命令即可随时输入 proxy_on / proxy_off。',
                code: hiddifyCommands.unixProfile,
              },
              {
                label: '立即生效并开启终端代理',
                hint: 'bash 用户把 ~/.zshrc 改为 ~/.bashrc；不需要代理时输入 proxy_off 即可关闭。',
                code: hiddifyCommands.unixReload,
              },
            ],
          },
          {
            id: 'powershell',
            tab: 'Windows PowerShell',
            intro: '在当前 PowerShell 窗口中设置代理环境变量，随后直接运行 claude、opencode、codex 或 git。',
            blocks: [
              {
                label: '在当前 PowerShell 开启代理',
                hint: `默认端口 ${HIDDIFY_MIXED_PORT}，请以 Hiddify Inbound 实际显示的 Mixed Port 为准。`,
                code: hiddifyCommands.pwshSet,
              },
              {
                label: '在当前 PowerShell 关闭代理',
                code: hiddifyCommands.pwshUnset,
              },
            ],
          },
          {
            id: 'cmd',
            tab: 'Windows CMD',
            intro: '如果使用传统命令提示符（CMD），用下方命令开启或清除当前窗口的代理变量。',
            blocks: [
              {
                label: '在当前 CMD 窗口开启代理',
                code: hiddifyCommands.cmdSet,
              },
              {
                label: '在当前 CMD 窗口关闭代理',
                code: hiddifyCommands.cmdUnset,
              },
            ],
          },
        ],
      },
      verifyTitle: '3 秒自检：确认终端真的走通了',
      verifyIntro: '启动 claude、opencode 或 codex 之前，先在同一个终端窗口跑下面两条命令验证：',
      checks: [
        {
          title: '1. 检查终端出口 IP 是否已切换为目标国家',
          code: hiddifyCommands.checkIp,
          expect: `会返回一串公网 IP 地址；确认该 IP 属于你当前连接的国家（${sharedVpnCountries.zh}之一），而不是本地国内 IP。`,
        },
        {
          title: '2. 检查 Anthropic API 是否能秒级响应',
          code: hiddifyCommands.checkAnthropic,
          expect: '只要立刻返回 HTTP 状态头（如 HTTP/2 200、403 或 404，而非长时间卡住 timeout / connection reset），就说明终端 TLS 通道已打通，可以放心运行 claude 或 opencode。',
        },
      ],
    },
    module4: {
      title: '四、偶尔去中国 / 网络受限地区：出发前准备与实战排障',
      intro: '平时在海外工作、偶尔回国探亲或出差到网络受限环境，最容易遇到的问题是落地后才发现没装客户端、节点只导入了一个，或终端工具突然报错。',
      disclaimerTitle: '先说实话（关于网络环境差异）',
      disclaimerText:
        '不同地区、运营商、酒店与企业 Wi-Fi 的网络策略差异很大，且可能随时变化。我们实事求是不承诺中国大陆跨境连接，也不作「100% 永不封锁」的夸大保证；但做好下面的出发前准备并按排障顺序处理，可以大幅减少临时失联的概率。',
      prepTitle: '出发前必做 3 件事',
      prepIntro: '落地后再找安装包或切外区商店往往很麻烦，建议起飞前在顺畅的网络下一次性做好：',
      prepItems: [
        {
          title: '1. 提前装好 Hiddify（尤其是 iPhone / iPad）',
          text: 'macOS、Windows 和 Android 直接从客户后台高速下载安装，macOS 提前完成无签名放行；iPhone / iPad 务必在出发前用海外 Apple ID 从 App Store 装好。',
        },
        {
          title: '2. 一次性导入全部 4 个国家并逐个测通',
          text: `4 国套餐用户把${sharedVpnCountries.zh}全部导入 Hiddify，起飞前逐个点连一次，确保手头有多个备选出口（单国轻量版若行程需要备用节点，可在后台补差升级为 4 国套餐）。`,
        },
        {
          title: '3. 提前把 TUN 模式和终端 proxy_on 跑通一次',
          text: '出发前把 Hiddify 的 VPN（TUN）模式授权好，在终端里配置好 proxy_on，并用两条 curl 命令实测通过，避免在机场或酒店 Wi-Fi 下手忙脚乱排查环境。',
        },
      ],
      troubleshootTitle: '落地后连不上 / Claude Code & OpenCode 报错：5 步快速排障',
      troubleshootIntro: '遇到断连或报错，按从上到下的顺序逐条排查，通常 2 分钟内能定位原因：',
      troubleshootSteps: [
        {
          symptom: '第 1 步：浏览器能打开海外网站，但终端工具报超时 / Connection error',
          action: '切到 VPN（TUN）模式，或终端运行 proxy_on',
          detail: '打开 Hiddify → Settings → Config Options → Service Mode 改为 VPN 重连（Windows 务必以管理员身份运行）；如果不方便开 TUN，就在终端执行 proxy_on 指向本地混合端口。',
        },
        {
          symptom: '第 2 步：curl https://api.ipify.org 仍是国内 IP，或 API 一直超时',
          action: '把 Region 从 China 改成 Other（全局）重连',
          detail: '某些新域名或本地 DNS 污染会导致分流规则把 AI 接口误判为直连。将 Hiddify 的 Region 切换为 Other 后断开重连，再跑一次 curl 自检。',
        },
        {
          symptom: '第 3 步：AI 工具报 403 / unsupported region（不支持的地区）',
          action: '确认节点所在国家，并关闭所有其他代理 / VPN 软件',
          detail: `检查当前选中的是${sharedVpnCountries.zh}节点之一，并彻底退出 Clash、Surge、Shadowrocket、公司 VPN 等软件，避免流量被其他工具劫持或走错出口。`,
        },
        {
          symptom: '第 4 步：在酒店、高铁或公司 Wi-Fi 下完全连不上',
          action: '先切手机热点排查，并在 Hiddify 换一个国家节点',
          detail: '不少酒店和企业内网会封锁特定端口或协议。先连手机 4G/5G 热点测试能否连上；同时在 Hiddify 里切换不同国家（例如 日本 ↔ 新加坡 ↔ 澳洲）。',
        },
        {
          symptom: '第 5 步：延迟太高、回复变慢，或偶尔触发风控 / 限流',
          action: '在 Hiddify 里测延迟，切换最快节点或换地区',
          detail: '点 Hiddify 的延迟测试优先选择日本或新加坡；如果某个共享出口临时遇到网站风控或限流，切换到澳洲或韩国节点通常即可缓解。',
        },
      ],
    },
    footerCta: {
      title: '准备好了？直接去后台拿节点',
      text: '登录 Metatree 客户后台，扫码或复制各国家 VLESS 链接，几分钟就能在电脑和手机上连好。',
      primary: '打开客户后台',
      secondary: '返回企业 VPN 介绍',
    },
  },
  en: {
    metaTitle: 'Hiddify Setup, Terminal Proxy & Travel Troubleshooting Guide',
    metaDescription:
      'Complete Metatree VPN setup manual for Hiddify on macOS (including unsigned DMG Gatekeeper fix), Windows, iOS and Android, terminal proxy setup for Claude Code / OpenCode / Codex, plus pre-trip prep and 5-step troubleshooting for restricted networks.',
    eyebrow: 'Metatree VPN Setup Guide',
    h1: 'Hiddify Client Setup & Terminal Proxy Guide',
    lead: 'Step-by-step installation for desktop and mobile, importing per-country VLESS configs, routing CLI tools like Claude Code, OpenCode and Codex through your VPN, plus pre-trip prep and practical troubleshooting for occasional travel to restricted networks.',
    planSummary: `Shared VPN includes 4 countries: ${sharedVpnCountries.en}. Personal and Team plans (${sharedPrice} / month) give you all 4 shared regions simultaneously with no per-person traffic cap; the Light plan (${lightPrice} / month, ${LIGHT_VPN_TRAFFIC_GB} GB per billing month) covers 1 country and can be changed at renewal.`,
    portalCta: 'Open Client Portal',
    vpnOverviewCta: 'See VPN plans',
    copyLabel: 'Copy',
    copiedLabel: 'Copied',
    copyFailedLabel: 'Select text to copy',
    navAria: 'Guide sections',
    sections: [
      { id: 'install', label: '1. Install & Import' },
      { id: 'settings', label: '2. Key Settings' },
      { id: 'terminal', label: '3. Terminal & CLI' },
      { id: 'travel', label: '4. Travel & Fixes' },
    ],
    module1: {
      title: '1. Download, Install & Import',
      intro: 'Install Hiddify for your device first, then scan the QR code or copy the per-country VLESS link directly from your Metatree Client Portal. No subscription link is required.',
      platformAria: 'Choose your platform',
      platforms: [
        {
          id: 'mac',
          tab: 'macOS',
          title: 'Install on macOS (Apple Silicon & Intel)',
          badge: 'Hiddify 6 Beta · Direct DMG',
          downloadLabel: 'Download Hiddify for macOS (DMG)',
          altStoreLabel: 'Apple Silicon: also available on the Mac App Store',
          steps: [
            'Download Hiddify-MacOS.dmg using the button above, double-click it, and drag Hiddify into your Applications folder.',
            'On first launch, macOS Gatekeeper may block the unsigned direct build. Follow either quick step below to allow it.',
            'If you use an Apple Silicon Mac (M1 / M2 / M3 / M4), you can alternatively install the Apple-signed version directly from the Mac App Store (requires a non-mainland Apple ID).',
          ],
          callout: {
            tone: 'warn',
            title: 'macOS says “unidentified developer” or “Hiddify is damaged”?',
            paragraphs: [
              'Why this happens: Direct DMG and Beta builds of Hiddify are not Apple-notarized/signed, so macOS Gatekeeper flags them on first launch. This is expected and not malware.',
            ],
            methods: [
              {
                title: 'Option 1: Allow in System Settings (GUI)',
                text: 'Right-click (or Control-click) Hiddify in Applications and select Open. If macOS still blocks it, open System Settings → Privacy & Security, scroll to the bottom, click Open Anyway, and enter your Mac password.',
              },
              {
                title: 'Option 2: If macOS says “is damaged and can’t be opened” (1-line Terminal fix)',
                text: 'Make sure Hiddify is in your Applications folder, then open Terminal and run this command to clear the macOS quarantine flag:',
                code: {
                  label: 'Remove macOS Gatekeeper quarantine attribute',
                  code: hiddifyCommands.macGatekeeper,
                },
              },
            ],
          },
        },
        {
          id: 'windows',
          tab: 'Windows',
          title: 'Install on Windows (64-bit)',
          badge: 'Hiddify 6 Beta · EXE Installer',
          downloadLabel: 'Download Hiddify for Windows (x64)',
          steps: [
            'Download Hiddify-Windows-Setup-x64.exe from the button above and run the installer.',
            'If Windows Defender SmartScreen shows a prompt, click More info → Run anyway.',
            'When you later enable VPN (TUN) mode for terminal tools such as Claude Code, OpenCode or Codex, quit Hiddify completely first, then right-click Hiddify and choose Run as administrator.',
          ],
        },
        {
          id: 'ios',
          tab: 'iPhone / iPad',
          title: 'Install on iPhone & iPad',
          badge: 'App Store',
          downloadLabel: 'Get Hiddify on the App Store',
          steps: [
            'Sign in to the App Store with a non-mainland Apple ID (for example Australia, United States, Singapore or Japan).',
            'Tap the button above, or search for “Hiddify” in the App Store and install it.',
            'The first time you connect, tap Allow when iOS asks to add a VPN configuration and confirm with Face ID or your passcode.',
          ],
          callout: {
            tone: 'warn',
            title: 'Important: Non-mainland Apple ID required',
            paragraphs: [
              'Hiddify is not listed in the mainland China App Store. Use an overseas Apple ID (such as Australia, US, Japan or Singapore) to download it, and install it before travelling to mainland China.',
            ],
          },
        },
        {
          id: 'android',
          tab: 'Android',
          title: 'Install on Android (arm64)',
          badge: 'Hiddify 6 Beta · Direct APK',
          downloadLabel: 'Download Hiddify for Android (APK)',
          steps: [
            'Download Hiddify-Android-arm64.apk directly using the button above — Google Play is not required.',
            'Open the downloaded APK and allow your browser to install apps if Android prompts you.',
            'When connecting for the first time, approve the system prompt allowing Hiddify to create a VPN connection.',
          ],
        },
      ],
      importTitle: 'Import your VLESS configs from the Client Portal',
      importIntro: 'Your Metatree Client Portal gives you a direct VLESS QR code and vless:// link for each country. Connect in 4 steps:',
      importSteps: [
        {
          title: 'Open VPN in your Client Portal',
          text: 'Sign in to the Metatree Client Portal and go to VPN. You will see the VLESS QR code and vless:// link for each country on your plan (no subscription link needed).',
        },
        {
          title: 'Scan the QR code or add from clipboard',
          text: 'Open Hiddify and tap + (New Profile). On a phone, scan the QR code on screen. On the same device, click Copy link in the portal and choose Add from clipboard in Hiddify.',
        },
        {
          title: 'Import all 4 countries as backups',
          text: `If you are on a 4-country plan (Personal or Team), import ${sharedVpnCountries.en} right away so you can switch with one tap whenever needed. Light plan users import their chosen single country.`,
        },
        {
          title: 'Connect and pick the lowest-latency country',
          text: 'Return to Hiddify’s home screen, tap the big Connect button, approve the VPN permission prompt, then run the latency test in the node list and select the fastest country.',
        },
      ],
      portalRule: 'Keep your configs private: your VLESS QR codes and links are for your own devices only. If a link is shared by mistake or you replace a device, click Create new ones in the portal to revoke old configs immediately.',
    },
    module2: {
      title: '2. Key Hiddify Settings',
      intro: 'When browsers work fine but terminal tools fail, or certain overseas sites refuse to load, these two settings solve the issue almost every time.',
      items: [
        {
          title: 'Service Mode (Proxy Mode)',
          subtitle: 'Where to find it: Settings → Config Options → Service Mode',
          options: [
            {
              name: 'System Proxy',
              text: 'The desktop default. Routes browsers and apps that honour system proxy settings (like Chrome or Safari), while terminal and CLI tools usually bypass it.',
            },
            {
              name: 'VPN (TUN Mode — virtual network adapter)',
              tag: 'Recommended for CLI tools',
              text: 'Creates a system-level virtual network interface that captures all traffic across the machine — including Claude Code, OpenCode, Codex, git and curl.',
            },
          ],
        },
        {
          title: 'Region (Split Routing)',
          subtitle: 'Where to find it: Settings → Config Options → Region',
          options: [
            {
              name: 'China (Split routing)',
              text: 'Everyday mode when you want domestic China sites and apps (such as WeChat) to connect directly while overseas services go through the VPN.',
            },
            {
              name: 'Other (Global VPN)',
              tag: 'Best for troubleshooting',
              text: 'Routes all traffic through the VPN with no split rules. Switch to Other and reconnect whenever websites fail, APIs time out, or DNS pollution occurs.',
            },
          ],
        },
      ],
      conflictTitle: 'Do not run other proxy or VPN apps at the same time',
      conflictText:
        'Fully quit Clash, Surge, Shadowrocket, V2Ray, corporate VPN clients or other proxy apps before connecting Hiddify. Running two proxy tools together causes local port, DNS and virtual routing conflicts.',
    },
    module3: {
      title: '3. Terminal & CLI Apps Setup (Claude Code / OpenCode / Codex / Git / curl)',
      intro: 'A very common surprise: Chrome opens Claude, ChatGPT and GitHub smoothly, yet claude, opencode, codex, git or curl inside your terminal still hang, time out, or throw Connection error.',
      whyTitle: 'Why does the browser work while the terminal fails?',
      whyText:
        'Hiddify desktop defaults to System Proxy mode. Browsers automatically read the system proxy, whereas most command-line tools (Claude Code, OpenCode, Codex, Node.js CLIs, git, curl) connect directly unless you either capture traffic at the OS network layer (TUN Mode) or set proxy environment variables.',
      methodA: {
        badge: 'Method A · Recommended & easiest',
        title: 'Turn on VPN (TUN Mode) for system-wide routing',
        intro: 'Once VPN (TUN) mode is enabled, every terminal tool automatically routes through Hiddify with zero shell configuration.',
        pathLabel: 'Setting path',
        pathValue: 'Hiddify → Settings → Config Options → Service Mode → select VPN',
        platforms: [
          {
            title: 'On macOS',
            text: 'The first time you select VPN (TUN) mode, macOS asks for your login password to authorize the system service and virtual network interface. Enter your password and reconnect — Claude Code, OpenCode, Codex and git will all work automatically.',
          },
          {
            title: 'On Windows',
            text: 'Windows requires administrator privileges to create a virtual network adapter. Fully exit Hiddify (including the system tray icon), right-click Hiddify → Run as administrator, then switch Service Mode to VPN and reconnect.',
          },
        ],
      },
      methodB: {
        badge: 'Method B · Without TUN, or if a CLI still bypasses it',
        title: 'Set terminal proxy environment variables (HTTP_PROXY / HTTPS_PROXY)',
        intro: 'If your device restricts TUN virtual adapters or a specific Node/CLI tool still connects directly, point your terminal explicitly to Hiddify’s local mixed proxy port.',
        portTipTitle: `Confirm your local port first (default ${HIDDIFY_MIXED_PORT})`,
        portTipText: `Check Hiddify → Settings → Config Options → Inbound and confirm the Mixed Port shown in your client (desktop Hiddify defaults to ${HIDDIFY_MIXED_PORT}; always use the port displayed in your settings). If you also use VPN (TUN) mode and want the local port kept active, enable Keep open in VPN mode.`,
        shellAria: 'Choose your shell',
        shells: [
          {
            id: 'unix',
            tab: 'macOS / Linux (zsh / bash)',
            intro: 'Use the first block for a one-off terminal session, or add the proxy_on / proxy_off helper functions to ~/.zshrc (or ~/.bashrc) so you can toggle terminal proxy with a single command.',
            blocks: [
              {
                label: 'Option 1: Current terminal window only',
                hint: `Lasts until you close this terminal tab. Replace ${HIDDIFY_MIXED_PORT} if your Mixed Port differs.`,
                code: hiddifyCommands.unixSession,
              },
              {
                label: 'Option 2: Add proxy_on / proxy_off shortcuts to ~/.zshrc (or ~/.bashrc)',
                hint: 'Append this block to ~/.zshrc (or ~/.bashrc for bash), save, then run the reload command below.',
                code: hiddifyCommands.unixProfile,
              },
              {
                label: 'Reload shell and turn terminal proxy on',
                hint: 'Use ~/.bashrc if you run bash. Run proxy_off whenever you want to turn it off.',
                code: hiddifyCommands.unixReload,
              },
            ],
          },
          {
            id: 'powershell',
            tab: 'Windows PowerShell',
            intro: 'Set the proxy environment variables in your current PowerShell window, then run claude, opencode, codex or git.',
            blocks: [
              {
                label: 'Enable proxy in current PowerShell window',
                hint: `Default Mixed Port is ${HIDDIFY_MIXED_PORT}. Match the port shown in Hiddify Inbound settings.`,
                code: hiddifyCommands.pwshSet,
              },
              {
                label: 'Disable proxy in current PowerShell window',
                code: hiddifyCommands.pwshUnset,
              },
            ],
          },
          {
            id: 'cmd',
            tab: 'Windows CMD',
            intro: 'If you use classic Command Prompt (CMD), run these commands in the active window.',
            blocks: [
              {
                label: 'Enable proxy in current CMD window',
                code: hiddifyCommands.cmdSet,
              },
              {
                label: 'Disable proxy in current CMD window',
                code: hiddifyCommands.cmdUnset,
              },
            ],
          },
        ],
      },
      verifyTitle: '3-second terminal self-check',
      verifyIntro: 'Run these two commands in the same terminal window before launching claude, opencode or codex:',
      checks: [
        {
          title: '1. Confirm your outbound IP is in a VPN country',
          code: hiddifyCommands.checkIp,
          expect: `Returns a public IP address belonging to your selected VPN country (${sharedVpnCountries.en}), not your local network IP.`,
        },
        {
          title: '2. Confirm Anthropic API responds without timing out',
          code: hiddifyCommands.checkAnthropic,
          expect: 'Receiving an immediate HTTP status header (such as HTTP/2 200, 403 or 404, instead of a timeout or connection reset) confirms TLS reachability. You are ready to launch claude or opencode.',
        },
      ],
    },
    module4: {
      title: '4. Travelling to Mainland China / Restricted Networks: Prep & Troubleshooting',
      intro: 'When you normally work overseas and occasionally travel to China or other restricted networks, most outages happen because the app was not installed beforehand, only one country was imported, or terminal settings were not tested before departure.',
      disclaimerTitle: 'A straightforward note on restricted networks',
      disclaimerText:
        'Network policies vary widely across regions, mobile carriers, hotels and corporate Wi-Fi, and can change without notice. We do not promise cross-border connectivity from mainland China or guarantee that connections will never be blocked. Completing the pre-trip checklist and following the steps below gives you the best chance to stay connected and recover quickly.',
      prepTitle: '3 must-do steps before you travel',
      prepIntro: 'App stores and download pages may be unreachable after landing. Finish these three checks before departure:',
      prepItems: [
        {
          title: '1. Install Hiddify ahead of time (especially on iOS)',
          text: 'Download macOS, Windows and Android installers directly from the Client Portal (and complete the macOS Gatekeeper allow step). On iPhone / iPad, install Hiddify from the App Store using a non-mainland Apple ID before leaving.',
        },
        {
          title: '2. Import all 4 countries and test each one',
          text: `On 4-country plans, import ${sharedVpnCountries.en} and connect to each country once before boarding so you always have backup exits ready. (Light plan users can upgrade to all 4 countries in the portal with unused days credited.)`,
        },
        {
          title: '3. Test TUN mode and proxy_on once before departure',
          text: 'Authorize VPN (TUN) mode in Hiddify, save proxy_on in your shell profile, and verify both curl checks succeed on a normal network before your trip.',
        },
      ],
      troubleshootTitle: '5-step quick fix when it won’t connect or Claude Code / OpenCode fails',
      troubleshootIntro: 'Work through these five checks in order — most issues are resolved within two minutes:',
      troubleshootSteps: [
        {
          symptom: 'Step 1: Browser works, but terminal tools time out or show Connection error',
          action: 'Switch to VPN (TUN) mode, or run proxy_on in the terminal',
          detail: 'Set Hiddify → Settings → Config Options → Service Mode to VPN and reconnect (on Windows, Run as administrator). If you cannot use TUN, run proxy_on to route CLI traffic through the local mixed port.',
        },
        {
          symptom: 'Step 2: curl https://api.ipify.org still shows a domestic IP, or APIs time out',
          action: 'Change Region from China to Other (Global) and reconnect',
          detail: 'Split-routing rules or local DNS pollution can send AI API endpoints directly instead of through the VPN. Switch Region to Other, reconnect, and re-run the curl check.',
        },
        {
          symptom: 'Step 3: AI tools return 403 or unsupported region',
          action: 'Confirm your active node country and quit all other VPN / proxy apps',
          detail: `Verify Hiddify is connected to ${sharedVpnCountries.en}, and completely quit Clash, Surge, Shadowrocket, corporate VPNs or any other proxy tool so nothing overrides your route.`,
        },
        {
          symptom: 'Step 4: Hotel, high-speed rail or office Wi-Fi blocks connections',
          action: 'Test on a mobile hotspot first, or switch country nodes in Hiddify',
          detail: 'Public and corporate Wi-Fi often filters specific ports or protocols. Switch to a mobile hotspot to isolate Wi-Fi blocking, and try another country node (for example Japan ↔ Singapore ↔ Australia).',
        },
        {
          symptom: 'Step 5: High latency, slow responses, or occasional rate limits',
          action: 'Run Hiddify’s latency test and switch to the fastest or a less busy country',
          detail: 'Start with Japan or Singapore for lower latency; if a service triggers regional rate limits or verification checks, switching to Australia or South Korea usually clears it.',
        },
      ],
    },
    footerCta: {
      title: 'Ready to connect?',
      text: 'Open your Metatree Client Portal to scan a QR code or copy your per-country VLESS links and connect in minutes.',
      primary: 'Open Client Portal',
      secondary: 'Back to Business VPN',
    },
  },
};
