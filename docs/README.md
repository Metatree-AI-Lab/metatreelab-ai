# 文档目录

内部内容（成本、供应商、后端、运维）不在这里，写在私有的内部文档里。

| 文档 | 内容 |
|---|---|
| [acceptance.md](acceptance.md) | 上线前的真实验收清单 |
| [prd/enterprise-overview.md](prd/enterprise-overview.md) | 企业服务总览：卖哪几样、共同规则、各项状态 |
| [prd/vpn.md](prd/vpn.md) | 个人、团队、企业专属 VPN |
| [prd/ai-membership.md](prd/ai-membership.md) | AI 会员 |
| [prd/mac.md](prd/mac.md) | 云端 Mac 和澳洲独立 Mac |
| [prd/portal-and-top-up.md](prd/portal-and-top-up.md) | 客户后台、员工、充值和发票 |
| [prd/ai-setup.md](prd/ai-setup.md) | 协助开通 Claude / Codex 账号 |
| [prd/subscription-payments.md](prd/subscription-payments.md) | 代付订阅：按月替客户付官方订阅 |
| [prd/features.md](prd/features.md) | 功能介绍页：每个功能的中英文网址和状态 |
| [prd/website.md](prd/website.md) | 整个网站、手机端，和企业服务以外的页面 |
| [../design.md](../design.md) | 视觉规范、图片来源和许可 |
| [../CONTENT_PLAN.md](../CONTENT_PLAN.md) | Insights 英文文章怎么写 |
| [../CHANGELOG.md](../CHANGELOG.md) | 改过什么 |

## PRD 怎么维护

- 每份都有：给谁用、参考对象、价格、流程、规则和限制、现在的状态、验收标准。
- 状态只用三种：**已上线**、**没上线**、**没验证**（页面或功能在线，但没有找到真的走通的记录）。
- 价格以 `src/data/enterprise.ts` 和线上为准。改价时同一次更新对应 PRD。
