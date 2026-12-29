/** How this browser can put the portal on the home screen. Null: not a phone, or already opened from there. */
export type HomeScreenWay = 'ask' | 'ios' | 'ios-other' | 'android' | 'in-app' | null;
type Browser = { agent: string; touches: number; standalone: boolean; /** The browser offered to install it. */ offered: boolean };

export function homeScreenWay({ agent, touches, standalone, offered }: Browser): HomeScreenWay {
  // An iPad says it is a Mac, but only one of them has a touch screen.
  const ios = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && touches > 1);
  const android = /Android/.test(agent);
  if (standalone || !(ios || android)) return null;
  // Browsers inside other apps cannot add anything.
  if (/MicroMessenger|FBAN|FBAV|Instagram|Line\/|XiaoHongShu|xhsdiscover|DingTalk|Lark|QQ\//i.test(agent)) return 'in-app';
  if (ios) return /CriOS|FxiOS|EdgiOS/.test(agent) ? 'ios-other' : 'ios';
  return offered ? 'ask' : 'android';
}
