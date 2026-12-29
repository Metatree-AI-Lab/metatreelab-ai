import type { Locale } from '../config/site';

type Text = Record<Locale, string>;
/** The Macs a customer can ask for, for software development and testing only. They all cost the same, and the exact machine is confirmed after an application. */
export const dedicatedMacs: { id: string; name: string; photo: string; alt: Text; use: Text }[] = [
  {
    id: 'mac-mini',
    name: 'Mac mini',
    photo: '/enterprise/mac-mini.webp',
    alt: { zh: '深色桌面上的 Mac mini，能看到背面的电源、网线和显示器接口', en: 'Mac mini on a dark desk, showing the power, network and display ports on its back' },
    use: { zh: '适合跑自动构建和长时间的开发任务。', en: 'For automated builds and development tasks that run for a long time.' },
  },
  {
    id: 'imac',
    name: 'iMac',
    photo: '/enterprise/imac.webp',
    alt: { zh: '书桌上的 iMac，前面放着键盘和鼠标', en: 'iMac on a desk with a keyboard and mouse in front of it' },
    use: { zh: '适合写 App 界面，对照模拟器调试。', en: 'For building app screens and debugging them next to the simulator.' },
  },
  {
    id: 'macbook-pro',
    name: 'MacBook Pro',
    photo: '/enterprise/macbook-pro.webp',
    alt: { zh: '木地板上打开的 MacBook Pro', en: 'Open MacBook Pro on a wooden floor' },
    use: { zh: '适合日常写代码、编译和测试。', en: 'For everyday coding, compiling and testing.' },
  },
];
