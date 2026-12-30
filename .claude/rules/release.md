---
paths:
  - ".github/**"
  - "astro.config.mjs"
  - "package.json"
  - "src/config/**"
  - "CHANGELOG.md"
  - "docs/acceptance.md"
---

# 发布

- 推到 `main` 就会自动发布 metatreelab.ai，包括之前没发布的提交。没有要求上线时，提交信息带 `[skip ci]`。
- 上线前要真的走一遍：注册、充值、开通、能用。只看页面不算验证。照 `docs/acceptance.md` 做。
- 前端依赖后端新功能时，后端先上线并读回来确认，再发网站。
- 发布后打开线上页面核对，报告写提交号、发布任务链接、测了什么、没测什么。
- 客户看得到的改动记进 `CHANGELOG.md`。
