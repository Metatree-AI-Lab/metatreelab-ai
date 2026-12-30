---
paths:
  - "src/components/portal/**"
  - "src/components/pages/EnterprisePortal.astro"
  - "src/pages/**/portal.astro"
---

# 客户后台

产品说明在 `docs/prd/portal-and-top-up.md` 和 `docs/prd/vpn.md`。

- VPN 直接给每个国家的 VLESS 二维码和 `vless` 链接，不给订阅链接。页面上不出现匠人域名。
- 配置只在页面上现取现画，不写进浏览器存储、日志、网址和错误信息。
- 能不能买、到没到账、扣了多少，只看服务器返回的状态，不因为从付款页回来就当成已付。
- 余额不够就带着差额去充值，不让客户自己算。
- 先充值后使用，不赊账、不月结。
- 公司能看到用量，看不到对话内容、网址、文件和画面。新增统计不能越过这条线。
- 退出登录要让服务器上的登录同时失效。
