# Metatree AI Lab 视觉规范

2026-12-29 上线的新样子（提交 `99b5e64`）。以前的纯黑底、网格线、玻璃卡片和大写小标签都不用了。

给公司老板看：安静、清楚、可信。不要花哨 3D、赛博朋克和炫酷大片。

## 样子

手机和电脑、公开页面和客户后台用同一套。

- **底和层次**：底 `#060908`，卡片 `#101513`，卡片里的控件 `#19201d`，再上一层 `#26302c`。靠深浅分层，不给卡片描边，也不画网格线。选中的卡片用 `#0f2a21` 底加 3px 绿圈。需要突出的一块用深绿渐变 `radial-gradient(90% 130% at 100% 0, #11513d, #0d1f19 72%)`，一页只用一两处。
- **字**：正文不小于 16px，辅助文字不小于 14px；`#f2f6f4`、`#c2cec8`、`#a3b0aa` 三级，对比度都在 4.5:1 以上。标题上面不放编号、全大写小标签和装饰点线。
- **圆角**：按钮是胶囊；卡片 28px，图和小格 18px，大面板 32px。主按钮绿底配深色字 `#00140e`。
- **按得到**：手机上能点的都不小于 44px。
- **图**：每个服务有自己的真图。VPN 用点阵地图加国旗，Mac 用实物照片，AI 用产品名，案例用真实网站截图。没有真图就不放，不画假界面。
- **动效**：只动 `transform` 和 `opacity`，用在换页、展开、选中和按下。系统开了“减弱动态效果”就全部停掉。
- **手机**：导航往下滚变实色，菜单从底部出来，价格和主按钮固定在底部。长说明收起来，横滑的一排要露出下一张。
- **电脑**：按宽屏重排，不是把手机版拉宽。
- **长文章和条款**：以好读为主，不硬塞图。

写在哪：颜色、字号和通用类在 `src/styles/global.css`，手机在 `src/styles/phone.css`；客户后台在 `src/components/portal/portal-look.css`，手机在 `portal-phone.css`；演示页在 `src/styles/demo-page.css`。

## 字体和品牌色

- 英文和数字 Satoshi，中文 Noto Sans SC、苹方；代码和数据用 Geist Mono。
- 品牌绿 `#00e5a0`，深一级 `#00b981`，浅一级 `#7df9c5`。绿色只用在主按钮、选中和少量重点。
- 数值以 `src/styles/global.css` 为准，这里只记为什么这样用。

## 手机桌面图标

图标、启动图和安装清单在 `public/app/`，由 `scripts/render-app-icons.mjs` 从 `public/favicon.svg` 生成，换标志后重跑。不加 service worker，不缓存页面、账号、余额和接口数据，免得手机上留住旧版本。

`public/og.png` 由 `pnpm render:og` 从 `public/og.svg` 生成，改了要重跑并一起提交。

## 客服二维码

`public/enterprise/wechat-amelia.png`。客服在微信里重置二维码后这张会失效，要换图。

## 照片来源与许可

云端 Mac 和澳洲独立 Mac 的照片在 `public/enterprise/`，都裁成 4:3、转黑白并压暗。`mac-studio.webp` 和 `mac-mini-2020.webp` 是产品原样，机身上有苹果标志。是图库照片，页面上不要写成自己机房的实拍。

| 文件 | 机器 | 来源 | 许可 |
|---|---|---|---|
| `mac-mini.webp` | Mac mini（2024 款背面） | [Wikimedia Commons，AzureSaturn](https://commons.wikimedia.org/wiki/File:Mac_mini_(M4,_2024)_-_Backside.jpg) | CC0，可商用、可修改 |
| `mac-mini-2020.webp` | Mac mini（2020 款背面，M1、M2 和 M2 Pro 用这张） | [Wikimedia Commons，Gerd Fahrenhorst](https://commons.wikimedia.org/wiki/File:Mac_mini_2020_(A1)_rear_view.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，可商用、可修改，用到的页面必须署名 |
| `mac-studio.webp` | Mac Studio（Ultra 和 Max 用这张） | [Wikimedia Commons，AzureSaturn](https://commons.wikimedia.org/wiki/File:Apple_Studio_Display_and_Mac_Studio_with_Peripherals.jpg) | CC0，可商用、可修改 |
| `imac.webp` | iMac 24 寸 | [Unsplash，Ishtiaq Khan Parag](https://unsplash.com/photos/a-computer-monitor-sitting-on-top-of-a-desk-Qyc13QBGaM4) | [Unsplash License](https://unsplash.com/license)，可商用、可修改 |
| `macbook-pro.webp` | MacBook Pro | [Pexels，Nikolaos Dimou](https://www.pexels.com/photo/macbook-pro-2506947/) | [Pexels License](https://www.pexels.com/license/)，可商用、可修改 |

其他素材：

| 素材 | 来源 | 许可 |
|---|---|---|
| VPN 点阵地图 | [Natural Earth](https://www.naturalearthdata.com/) 陆地轮廓，转成点阵 | 公有领域 |
| `public/flags/` 国旗 | [flag-icons](https://github.com/lipis/flag-icons) | MIT |
| 图标 | [Phosphor Icons](https://phosphoricons.com/) | MIT |
| `public/models/` 模型公司的标志 | Claude：Anthropic press kit；OpenAI：openai.com/brand 反白版；MiniMax：minimax.io 页头标志；豆包：doubao.com 图标 | 各家商标，只用来标明支持哪些模型；不改形状、颜色和透明度 |
| `public/work/`、`public/demo/` | 案例网站和我们自己的演示页、产品的真实截图 | 自有产品或已公开展示的案例 |
