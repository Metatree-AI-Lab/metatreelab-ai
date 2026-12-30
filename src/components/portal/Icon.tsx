/** Line icons for the menu and the cards. */
const icons = {
  overview: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  vpn: 'M12 3l8 3v6c0 4.6-3.3 7.7-8 9-4.7-1.3-8-4.4-8-9V6zM8.8 12l2.3 2.3 4.2-4.4',
  speed: 'M4 17a8.5 8.5 0 1 1 16 0M12 15l4-5',
  macs: 'M3 5h18v11H3zM8.5 20h7M12 16v4',
  'ai-seats': 'M12 3l2 5.6 5.6 2-5.6 2-2 5.6-2-5.6-5.6-2 5.6-2zM19 16v5M16.5 18.5h5',
  ai: 'M4 5h16v11h-8.5L7 20v-4H4zM8 10.5h8',
  'proxy-pay': 'M3 6h18v12H3zM3 10h18M7 14.5h4M15.5 14.5l1.2 1.2 2.3-2.4',
  staff: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-3.8 3-6 6.5-6s6.1 2.2 6.5 6M16 4.5a3.2 3.2 0 0 1 0 6M18 14.3c2 .8 3.2 2.7 3.5 5.7',
  usage: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  topups: 'M3 7h15a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 7l11-3.5V7M16.5 13.5h.01',
  spending: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  billing: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  status: 'M3 12h4l2.5-7 5 14 2.5-7h4',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  more: 'M4 7h16M4 12h16M4 17h16',
  refresh: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6',
};
export type IconName = keyof typeof icons;
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="mp-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>
);

export const isIcon = (id: string): id is IconName => Object.hasOwn(icons, id);
