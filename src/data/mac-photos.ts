import type { Locale } from '../config/site.ts';

type Text = Record<Locale, string>;
type Look = { machine: string; photo: string; alt: Text };
const studio: Look = { machine: 'Mac Studio', photo: '/enterprise/mac-studio.webp', alt: { zh: '木桌上的 Mac Studio', en: 'Mac Studio on a wooden desk' } };
const mini: Look = { machine: 'Mac mini', photo: '/enterprise/mac-mini.webp', alt: { zh: '深色桌面上的 Mac mini', en: 'Mac mini on a dark desk' } };
const earlierMini: Look = { machine: 'Mac mini', photo: '/enterprise/mac-mini-2020.webp', alt: { zh: '桌面上的 Mac mini，能看到背面的接口', en: 'Mac mini on a desk, showing the ports on its back' } };
/** The machine a chip comes in. The Mac mini got a new body with the M4. */
export const macLook = (chip: string) => /Ultra|Max/.test(chip) ? studio : chip.startsWith('M4') ? mini : earlierMini;
/** CC BY 4.0 asks for this wherever the photo of the earlier Mac mini is shown. The other sources are in design.md. */
export const macPhotoCredit = {
  photo: 'https://commons.wikimedia.org/wiki/File:Mac_mini_2020_(A1)_rear_view.jpg',
  author: 'Gerd Fahrenhorst',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
};
