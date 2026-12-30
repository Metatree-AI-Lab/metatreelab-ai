import { consultants } from './consultants';

/** Figures shown on the home page and in the deck. Each one can be checked: the first two are counted from the consultants page. */
export const companyFacts = [
  { value: String(consultants.length), label: { en: 'Consultants, booked per project', zh: '位顾问，按项目派出' } },
  { value: String(new Set(consultants.map((c) => c.city.en)).size), label: { en: 'Australian cities our consultants work from', zh: '座澳洲城市有我们的顾问' } },
  { value: '2017', label: { en: 'The year JR Academy, our parent, was founded', zh: '母公司匠人学院成立的年份' } },
  { value: '2', label: { en: 'Working languages: English and Chinese', zh: '种工作语言：中文和英文' } },
];
