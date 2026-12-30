# Metatree AI Lab 网站：共用规则

**改哪个功能，先读 `docs/prd/` 里对应的那份（含「参考对象」），再读 `docs/acceptance.md`；没照验收清单真的走完，不能报「做好了」，没测的步骤写明没测。**

所有 AI 工具都以本文件为准。`CLAUDE.md`、`GEMINI.md` 只引入它。文档目录在 `docs/README.md`。

`.claude/rules/` 是分主题的规则。Claude 改到相关文件时自动读；其他工具动手前自己打开：

| 要改的 | 先读 |
|---|---|
| 任何文件（仓库是公开的） | `.claude/rules/public-repo.md` |
| 文案、价格、条款 | `.claude/rules/copy-and-prices.md` |
| 样式、版面、手机端 | `.claude/rules/design.md`、`design.md` |
| 客户后台 | `.claude/rules/portal.md` |
| 提交、推送、上线 | `.claude/rules/release.md` |

## 主人的决定

- 看网站的人一般是公司老板。
- 中英文页面内容一致，同一次改完。`/insights/` 文章只有英文。
- 每页一个主要按钮。能直接开通或付款的，不写「联系我们」。
- 不编造客户、数据和成果，也不写「示例、虚构、模拟数据、仅供演示」这类标签。
- 功能上线就能直接用，不为它新增一堆环境变量。
- 官网链接用 `https://jracademy.ai`，后台用 `https://admin.jracademy.ai`；旧域名 `jiangren.com.au` 只留作历史。接口地址 `https://api.jiangren.com.au` 不变，邮件、视频和静态资源地址也不跟着改。（2026-11-10）

## 从代码里不容易看出来的

- 静态网站，没有自己的后端。注册、余额、VPN、AI 和申请表都调用 `api.jiangren.com.au`；允许哪些来源访问由后端控制，表单在线上没反应时先查这个。
- 价格和计费规则只在 `src/data/enterprise.ts`。AI 会员实际收多少、能用哪些模型，以后端接口返回的为准，代码里的只是读到之前先显示的，两边要一致。
- `src/config/switches.ts` 的 `SELF_SERVICE_PATH` 只管云端 Mac 和专属 VPN 页的自助文案。共享 VPN 和 AI 会员已经自助，不受它影响。
- `src/pages/` 和 `src/pages/zh/` 只是薄薄一层，内容在 `src/components/pages/`。
- 站内链接以斜杠结尾。
