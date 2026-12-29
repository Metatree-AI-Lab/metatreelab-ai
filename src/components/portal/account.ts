import type { Me } from './api';
import type { Locale } from '../../config/site';
import type { T } from './text';

/** Goes with every account request: whose emails are sent, and in which language. */
export const origin = (locale: Locale) => ({ source: 'metatree' as const, locale });

/** Why the sign-in page is shown again. */
export type Ended = 'expired' | 'elsewhere' | 'denied' | 'suspended-admin' | 'suspended-member' | 'registered' | 'reset' | 'changed' | null;

/** The server refuses in the same way whoever was switched off, so the account itself is asked. */
export function endedBy(me: Me | null): Ended {
  if (me?.status !== 'active' || !me.business || me.business.status === 'active') return 'denied';
  return me.role === 'admin' ? 'suspended-admin' : 'suspended-member';
}

/** `contact` puts our address under the text. */
export type Message = { text: string; contact?: boolean };
export function endedText(ended: Ended, t: T): Message | undefined {
  switch (ended) {
    case 'expired': return { text: t('登录已过期，请重新登录。', 'Your session has expired. Please sign in again.') };
    // In another tab: signed out there, or the server ended it there.
    case 'elsewhere': return { text: t('你在别的标签页退出了登录，或登录已失效，请重新登录。', 'You signed out in another tab, or your session ended. Please sign in again.') };
    case 'denied': return { text: t('这个账号没有访问权限，请联系企业管理员。', 'This account does not have access. Please contact your company administrator.') };
    case 'suspended-admin': return { text: t('企业账号已暂停，请联系我们。', 'This business account is suspended. Please contact us.'), contact: true };
    case 'suspended-member': return { text: t('企业账号已暂停，请联系企业管理员。', 'This business account is suspended. Please contact your company administrator.') };
    case 'registered': return { text: t('账号已建好，请登录。', 'Your account is ready. Please sign in.') };
    case 'changed': return { text: t('密码已改好，请用新密码登录。', 'Your password has been changed. Please sign in with the new one.') };
    case 'reset': return { text: t('密码已设置好，请登录。', 'Your password is set. Please sign in.') };
  }
}
/** Refused at sign-in. While the server does not say who is asking, the text covers both. */
export const refusedText = (t: T, role?: string): Message => (role === 'admin' || role === 'member') ? endedText(`suspended-${role}`, t)! : ({
  text: t('企业账号已暂停。员工请联系企业管理员，管理员请联系我们。', 'This business account is suspended. Employees, please contact your company administrator. Administrators, please contact us.'),
  contact: true,
});

export const sizes = ['1-10', '11-50', '51-200', '201-500', '500+'];
export const PASSWORD_MIN = 8;
const tooShort = (t: T) => t(`密码至少要 ${PASSWORD_MIN} 位。`, `The password needs at least ${PASSWORD_MIN} characters.`);
export const CODE_LENGTH = 6;
export type Registration = { personal: boolean; name: string; title: string; phone: string; company: string; size: string; email: string; code: string; password: string };
export type Problem = { field: keyof Registration; text: string };

export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
export const emailProblem = (email: string, t: T): Problem | undefined =>
  !email.trim() ? { field: 'email', text: t('请填写邮箱。', 'Enter your email address.') }
    : !validEmail(email) ? { field: 'email', text: t('邮箱格式不对，请检查。', 'This email address is not valid.') } : undefined;

export const codeProblem = (code: string, t: T): Problem | undefined =>
  new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code) ? undefined
    : { field: 'code', text: t(`请填写邮件里的 ${CODE_LENGTH} 位验证码。`, `Enter the ${CODE_LENGTH}-digit code from the email.`) };

/** The first thing to correct, in the order of the form. */
export function registrationProblem(form: Registration, t: T, needsCode = true): Problem | undefined {
  if (!form.personal && !form.company.trim()) return { field: 'company', text: t('请填写公司名称。', 'Enter your company name.') };
  if (!form.name.trim()) return { field: 'name', text: t('请填写你的姓名。', 'Enter your name.') };
  const email = emailProblem(form.email, t);
  if (email) return email;
  const code = needsCode && codeProblem(form.code, t);
  if (code) return code;
  if (form.password.length < PASSWORD_MIN) return { field: 'password', text: tooShort(t) };
}

export type NewPassword = { current?: string; password: string };
export type PasswordProblem = { field?: keyof NewPassword; text: string };
export function passwordProblem({ current, password }: NewPassword, t: T): PasswordProblem | undefined {
  if (current === '') return { field: 'current', text: t('请填写现在的密码。', 'Enter your current password.') };
  if (password.length < PASSWORD_MIN) return { field: 'password', text: tooShort(t) };
  if (password === current) return { field: 'password', text: t('新密码不能和现在的一样。', 'The new password must be different from the current one.') };
}
/** The server explains most of these in Chinese only. */
export function passwordRefused(code: string, t: T): PasswordProblem | undefined {
  if (code === 'PASSWORD_TOO_SHORT') return { field: 'password', text: tooShort(t) };
  if (code === '当前密码错误') return { field: 'current', text: t('现在的密码不对，请检查。', 'The current password is not correct.') };
  if (code === '重置链接无效或已过期') return { text: t('这个链接已过期，或者已经用过了。可以重新发送一个。', 'This link has expired or was already used. You can have a new one sent.') };
}

/** Why a company cannot use its invitation. `signIn`: the account exists already. */
export type Refusal = Message & { signIn?: boolean };
export function invitationRefused(code: string | undefined, t: T): Refusal | undefined {
  const used = { text: t('这个邀请已经用过了，账号已经建好，请直接登录。', 'This invitation was already used and the account exists. Please sign in.'), signIn: true };
  const reasons: Record<string, Refusal> = {
    该邀请已被使用: used,
    该邮箱已注册: { text: t('这个邮箱已经有账号了，请直接登录。', 'This email address already has an account. Please sign in.'), signIn: true },
    邀请链接已过期: { text: t('这个邀请已过期。请联系我们，重新发送一封。', 'This invitation has expired. Please contact us to have a new one sent.'), contact: true },
    邀请链接无效: { text: t('这个邀请链接无效。请从邮件里重新点开，还是不行就联系我们。', 'This invitation link is not valid. Open it from the email again, or contact us if that does not help.'), contact: true },
  };
  return code !== undefined && Object.hasOwn(reasons, code) ? reasons[code] : undefined;
}

export const registrationBody = (form: Registration, t: T) => ({
  ...(form.personal ? { accountType: 'personal' } : {
    businessName: form.company.trim(),
    // Required by the server, and not asked for here.
    industry: '',
    size: form.size,
    contactTitle: form.title.trim() || t('管理员', 'Administrator'),
    contactPhone: form.phone.trim(),
  }),
  contactName: form.name.trim(),
  contactEmail: form.email.trim(),
  ...(form.code ? { verificationCode: form.code } : {}),
  password: form.password,
});

/** The server explains most of these in Chinese only. Nothing for a reason not known here. */
export function registrationRefused(code: string, t: T): Problem | undefined {
  const reasons: Record<string, Problem> = {
    PASSWORD_TOO_SHORT: { field: 'password', text: tooShort(t) },
    该邮箱已注册: { field: 'email', text: t('这个邮箱已经注册过了，请直接登录，或者换一个邮箱。', 'This email address is already registered. Sign in, or use another one.') },
    该邮箱有待接受的邀请: { field: 'email', text: t('这个邮箱已经收到邀请，请从邀请邮件里的链接注册。', 'This address has an invitation. Please use the link in that email.') },
    验证码错误: { field: 'code', text: t('验证码不对，请核对邮件里的数字。', 'The code is not correct. Check the digits in the email.') },
    '验证码已过期，请重新获取': { field: 'code', text: t('验证码已过期，请重新获取。', 'The code has expired. Get a new one.') },
    '验证码错误次数过多，请重新获取': { field: 'code', text: t('验证码输错太多次，请重新获取。', 'Too many wrong attempts. Get a new code.') },
  };
  reasons['该企业已注册'] = reasons['该邮箱已注册'];
  return Object.hasOwn(reasons, code) ? reasons[code] : undefined;
}
