# 功能介绍页

核对日期：2027-01-03。每个功能一个中文网址、一个英文网址，方便单独发给客户。

## 给谁用

想知道“能不能做某件事”的客户，和要把某个功能发给客户看的同事。

## 参考对象

- 参考大软件公司官网的功能页：一页讲清一件事，第一屏就是真实界面。
- 必须一样：能单独分享，能从索引找到，有下一步按钮。
- 故意不同：还没开放的功能直接写“还未开放”，并写现在可以怎么做，不放下载或购买按钮。

## 流程

导航“更多” → 功能索引 → 功能页 → 客户后台、套餐页或教程。套餐页和 Hiddify 教程也列出相关功能。

## 规则和限制

- 内容在 `src/data/features/`，页面只有一个模板 `FeaturePage.astro`。价格只从 `src/data/enterprise.ts` 取。
- 状态只有三种：**现在能用**、**桌面 App，还未开放下载**、**还未开放**。功能开放时改 `status`，并删掉 `today`。
- 已经有专页的功能不重复开页，索引直接链接过去。
- 图片在 `public/features/`，用真实界面截取，不能有真实客户资料、可用的链接或二维码。
- 续费页：轻量版每个付费月 50 GB，跨期时可能短暂停用。不承诺全程不断线、固定时间恢复，或任何情况都不会直连。节点加入新用户和跨期续费是两件事，不能拿前者当续费保证。

## 现在的状态

共 77 个功能：原有专页 9 个，新增 68 个。功能页**没上线**，等合并和部署。“现在能用”指功能入口在线，付款和完整流程的验证情况看各自的 PRD。

### 连接和排障

| 功能 | 谁用 | 状态 | PRD | 英文 | 中文 |
|---|---|---|---|---|---|
| 粘贴链接导入 | 所有人，不用注册 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/import-link/` | `/zh/features/import-link/` |
| 二维码图片导入 | 所有人，不用注册 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/import-qr/` | `/zh/features/import-qr/` |
| 本机节点管理 | 所有人，不用注册 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/saved-nodes/` | `/zh/features/saved-nodes/` |
| 一键连接 | 有配置的人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/connect/` | `/zh/features/connect/` |
| 切换国家 | 四国版、团队版、企业专属 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/switch-region/` | `/zh/features/switch-region/` |
| 节点测速 | 有配置的人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/speed-test/` | `/zh/features/speed-test/` |
| 智能分流 | 有配置的人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/smart-routing/` | `/zh/features/smart-routing/` |
| 差旅强连模式 | 有配置的人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/travel-mode/` | `/zh/features/travel-mode/` |
| TUN 模式 | 开发者 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/tun-mode/` | `/zh/features/tun-mode/` |
| 在终端用 Claude Code | 开发者 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/claude-code-terminal/` | `/zh/features/claude-code-terminal/` |
| 终端代理命令 | 开发者 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/terminal-proxy/` | `/zh/features/terminal-proxy/` |
| AI 连通体检 | 所有人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/ai-health-check/` | `/zh/features/ai-health-check/` |
| 代理冲突检查 | 开发者、IT | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/conflict-check/` | `/zh/features/conflict-check/` |
| 脱敏诊断报告 | 所有人、IT | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/diagnostics/` | `/zh/features/diagnostics/` |
| 托盘快捷菜单 | 所有人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/tray/` | `/zh/features/tray/` |
| 断开后恢复网络 | 所有人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/network-restore/` | `/zh/features/network-restore/` |
| 中英文界面 | 所有人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/app-language/` | `/zh/features/app-language/` |
| 检查更新 | 所有人、IT | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/app-updates/` | `/zh/features/app-updates/` |
| Hiddify 连接教程 | 所有 VPN 客户 | 现在能用 | [vpn](vpn.md) | `/services/enterprise/vpn/hiddify-guide/` | `/zh/services/enterprise/vpn/hiddify-guide/` |

### 账号

| 功能 | 谁用 | 状态 | PRD | 英文 | 中文 |
|---|---|---|---|---|---|
| 注册账号 | 新客户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/sign-up/` | `/zh/features/sign-up/` |
| 登录后自动取配置 | 已有套餐的人 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/account-sync/` | `/zh/features/account-sync/` |
| 找回密码 | 有账号的人 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/password-reset/` | `/zh/features/password-reset/` |
| 改密码和全部退出 | 有账号的人 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/account-security/` | `/zh/features/account-security/` |
| 员工加入公司 | 员工 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/join-company/` | `/zh/features/join-company/` |
| 3 天 VPN 试用 | 新客户 | 还未开放 | 桌面 App（内部文档） | `/features/vpn-trial/` | `/zh/features/vpn-trial/` |

### 套餐和购买

| 功能 | 谁用 | 状态 | PRD | 英文 | 中文 |
|---|---|---|---|---|---|
| 单国轻量套餐 | 个人 | 现在能用 | [vpn](vpn.md) | `/features/light-vpn/` | `/zh/features/light-vpn/` |
| App 内服务目录 | App 用户 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/app-store/` | `/zh/features/app-store/` |
| App 内下单 | App 用户 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/in-app-checkout/` | `/zh/features/in-app-checkout/` |
| 免注册购买 | 个人、小团队，不用注册 | 还未开放 | 桌面 App（内部文档） | `/features/guest-checkout/` | `/zh/features/guest-checkout/` |
| 按席位分发配置 | 小团队，不用注册 | 还未开放 | 桌面 App（内部文档） | `/features/team-delivery/` | `/zh/features/team-delivery/` |
| 余额不够只补差额 | 有余额的客户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/pay-the-difference/` | `/zh/features/pay-the-difference/` |
| 按国家领链接和二维码 | 所有 VPN 客户 | 现在能用 | [vpn](vpn.md) | `/features/collect-config/` | `/zh/features/collect-config/` |
| 跨设备找回订单 | 免注册买过的人 | 还未开放 | 桌面 App（内部文档） | `/features/recover-order/` | `/zh/features/recover-order/` |
| 付款中断后继续 | 付款中断的客户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/payment-recovery/` | `/zh/features/payment-recovery/` |
| 自动续费 | 所有月付 VPN 客户 | 现在能用 | [vpn](vpn.md) | `/features/auto-renewal/` | `/zh/features/auto-renewal/` |
| 轻量版换国家 | 轻量版客户 | 现在能用 | [vpn](vpn.md) | `/features/change-light-country/` | `/zh/features/change-light-country/` |
| 升级四国版 | 轻量版客户 | 现在能用 | [vpn](vpn.md) | `/features/upgrade-plan/` | `/zh/features/upgrade-plan/` |
| 流量用量和提醒 | 轻量版客户 | 桌面 App，还未开放下载 | 桌面 App（内部文档） | `/features/traffic-usage/` | `/zh/features/traffic-usage/` |
| 恢复暂停的套餐 | 套餐暂停的客户、管理员 | 现在能用 | [vpn](vpn.md) | `/features/resume-plan/` | `/zh/features/resume-plan/` |
| 重新生成配置 | 所有 VPN 客户 | 现在能用 | [vpn](vpn.md) | `/features/reset-config/` | `/zh/features/reset-config/` |
| 个人 VPN | 个人 | 现在能用 | [vpn](vpn.md) | `/services/enterprise/vpn/individual/` | `/zh/services/enterprise/vpn/individual/` |
| VPN 套餐比较 | 所有人 | 现在能用 | [vpn](vpn.md) | `/services/enterprise/vpn/` | `/zh/services/enterprise/vpn/` |

### 团队管理

| 功能 | 谁用 | 状态 | PRD | 英文 | 中文 |
|---|---|---|---|---|---|
| 席位管理 | 管理员 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/team-seats/` | `/zh/features/team-seats/` |
| 邀请员工 | 管理员 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/invite-employees/` | `/zh/features/invite-employees/` |
| 离职收回权限 | 管理员 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/revoke-access/` | `/zh/features/revoke-access/` |
| 团队用量 | 管理员；员工看自己的 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/team-usage/` | `/zh/features/team-usage/` |
| 管理操作记录 | 管理员 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/activity-log/` | `/zh/features/activity-log/` |
| 团队 VPN | 公司 | 现在能用 | [vpn](vpn.md) | `/services/enterprise/vpn/team/` | `/zh/services/enterprise/vpn/team/` |
| 企业专属 VPN | 公司 | 现在能用 | [vpn](vpn.md) | `/services/enterprise/vpn/dedicated/` | `/zh/services/enterprise/vpn/dedicated/` |

### AI

| 功能 | 谁用 | 状态 | PRD | 英文 | 中文 |
|---|---|---|---|---|---|
| AI 对话 | 有 AI 席位的人 | 现在能用 | [ai-membership](ai-membership.md) | `/features/ai-chat/` | `/zh/features/ai-chat/` |
| AI 生成图片 | 有 AI 席位的人 | 现在能用 | [ai-membership](ai-membership.md) | `/features/ai-images/` | `/zh/features/ai-images/` |
| AI 密钥 | 开发者，有 AI 席位 | 现在能用 | [ai-membership](ai-membership.md) | `/features/ai-keys/` | `/zh/features/ai-keys/` |
| 可选模型 | 管理员、员工 | 现在能用 | [ai-membership](ai-membership.md) | `/features/ai-models/` | `/zh/features/ai-models/` |
| AI 席位管理 | 管理员 | 现在能用 | [ai-membership](ai-membership.md) | `/features/ai-seats/` | `/zh/features/ai-seats/` |
| AI 每月上限和提醒 | 管理员 | 现在能用 | [ai-membership](ai-membership.md) | `/features/ai-limits/` | `/zh/features/ai-limits/` |
| AI 订阅代买 | 已有官方 AI 账号的人 | 现在能用 | [subscription-payments](subscription-payments.md) | `/features/subscription-payments/` | `/zh/features/subscription-payments/` |
| 代买进度和停续 | 代买客户 | 现在能用 | [subscription-payments](subscription-payments.md) | `/features/subscription-orders/` | `/zh/features/subscription-orders/` |
| AI 会员 | 公司、个人 | 现在能用 | [ai-membership](ai-membership.md) | `/services/enterprise/ai/` | `/zh/services/enterprise/ai/` |
| 协助开通 Claude / Codex | 想要自己的 Claude / Codex 账号的人 | 现在能用 | [ai-setup](ai-setup.md) | `/services/enterprise/ai-setup/` | `/zh/services/enterprise/ai-setup/` |

### 云端 Mac

| 功能 | 谁用 | 状态 | PRD | 英文 | 中文 |
|---|---|---|---|---|---|
| Mac 小时数 | 开发者 | 还未开放 | [mac](mac.md) | `/features/mac-hours/` | `/zh/features/mac-hours/` |
| 自助开机和关机 | 开发者 | 还未开放 | [mac](mac.md) | `/features/mac-power/` | `/zh/features/mac-power/` |
| 暂停计时 | 开发者 | 还未开放 | [mac](mac.md) | `/features/mac-pause/` | `/zh/features/mac-pause/` |
| 预约开机 | 开发者、老师 | 还未开放 | [mac](mac.md) | `/features/mac-booking/` | `/zh/features/mac-booking/` |
| 浏览器打开 Mac 桌面 | 开发者、设计师 | 还未开放 | [mac](mac.md) | `/features/mac-desktop/` | `/zh/features/mac-desktop/` |
| 用 macOS 屏幕共享连接 | 开发者 | 还未开放 | [mac](mac.md) | `/features/mac-screen-sharing/` | `/zh/features/mac-screen-sharing/` |
| 用 SSH 连接 | 开发者 | 还未开放 | [mac](mac.md) | `/features/mac-ssh/` | `/zh/features/mac-ssh/` |
| 授权员工用 Mac | 管理员 | 还未开放 | [mac](mac.md) | `/features/mac-team-access/` | `/zh/features/mac-team-access/` |
| 云端 Mac | 开发者 | 现在能用 | [mac](mac.md) | `/services/enterprise/cloud-mac/` | `/zh/services/enterprise/cloud-mac/` |
| 澳洲独立 Mac | 需要整月独占 Mac 的公司 | 现在能用 | [mac](mac.md) | `/services/enterprise/dedicated-mac/` | `/zh/services/enterprise/dedicated-mac/` |

### 付款和服务状态

| 功能 | 谁用 | 状态 | PRD | 英文 | 中文 |
|---|---|---|---|---|---|
| 余额充值 | 所有客户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/top-up/` | `/zh/features/top-up/` |
| 优惠券 | 有优惠券的客户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/coupon/` | `/zh/features/coupon/` |
| 发票、收据和月结单 | 管理员、财务 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/invoices/` | `/zh/features/invoices/` |
| 银行转账 | 公司、财务 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/bank-transfer/` | `/zh/features/bank-transfer/` |
| 消费明细 | 管理员、财务 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/spending/` | `/zh/features/spending/` |
| 服务状态 | 所有客户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/service-status/` | `/zh/features/service-status/` |
| 网页测速 | VPN 客户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/web-speed-test/` | `/zh/features/web-speed-test/` |
| 后台加到手机桌面 | 手机用户 | 现在能用 | [portal-and-top-up](portal-and-top-up.md) | `/features/home-screen/` | `/zh/features/home-screen/` |

## 验收标准

- 中英文网址都能打开，标题、描述、canonical 和 hreflang 各不相同且对应正确，都在网站地图里。
- 每页至少有一个索引以外的页面链接到它，没有断链。
- 宽度 360、390、768、1440 都不横向溢出，能点的不小于 44px。
- 没开放的功能没有下载、购买或失效入口。
- `node --test src/data/features/features.test.ts` 通过。
