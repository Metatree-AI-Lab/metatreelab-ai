// astro.config.mjs 和页面都从这里读，本地开发时两部分始终可见。

/** 企业门户。false：生产构建不输出门户页面和导航入口，也不写进 sitemap。
 * 注册和充值都要同意条款，所以打开时 LEGAL_EFFECTIVE 不能空着，否则构建报错。 */
export const PORTAL_IN_PRODUCTION = true;

/** 服务条款和隐私政策的生效日期，页面上会显示。空着：生产构建不输出这两页，页脚链接也不显示。 */
export const LEGAL_EFFECTIVE = '2026-12-29';
