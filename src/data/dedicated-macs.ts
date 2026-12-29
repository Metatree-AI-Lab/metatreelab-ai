import type { Locale } from '../config/site';

type Text = Record<Locale, string>;
/** The Macs a customer can ask for. They all cost the same, and the exact machine is confirmed after an application. */
export const dedicatedMacs: { id: string; name: string; photo: string; alt: Text; use: Text }[] = [
  {
    id: 'mac-mini',
    name: 'Mac mini',
    photo: '/enterprise/mac-mini.webp',
    alt: { zh: '深色桌面上的 Mac mini，能看到背面的电源、网线和显示器接口', en: 'Mac mini on a dark desk, showing the power, network and display ports on its back' },
    use: { zh: '适合写代码、跑自动构建，只要一台随时能连上的 Mac。', en: 'For coding and automated builds, when you just need a Mac you can always reach.' },
  },
  {
    id: 'imac',
    name: 'iMac',
    photo: '/enterprise/imac.webp',
    alt: { zh: '书桌上的 iMac，前面放着键盘和鼠标', en: 'iMac on a desk with a keyboard and mouse in front of it' },
    use: { zh: '适合做设计、修图和日常办公，整天对着屏幕的人。', en: 'For design, photo editing and office work, if you are at the screen all day.' },
  },
  {
    id: 'macbook-pro',
    name: 'MacBook Pro',
    photo: '/enterprise/macbook-pro.webp',
    alt: { zh: '木地板上打开的 MacBook Pro', en: 'Open MacBook Pro on a wooden floor' },
    use: { zh: '适合写代码、剪视频、做设计都要来一点的人。', en: 'For people who switch between coding, video editing and design.' },
  },
];
