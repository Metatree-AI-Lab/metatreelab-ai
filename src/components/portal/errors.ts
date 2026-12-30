import type { Locale } from '../../config/site';
import { aiErrors } from './ai';
import { ApiError } from './api';
import { dateTime, money, type T } from './text';

export function errorText(error: unknown, t: T) {
  const { status, code, detail: { availableAt, usedBy, minCents, maxCents } } = error instanceof ApiError ? error : new ApiError(-1);
  const again = availableAt && dateTime(availableAt, t('zh', 'en') as Locale);
  const known: Record<string, string> = {
    COMPANY_SHARED_VPN_OPEN: t('已有共享 VPN 套餐正在生效或等待续费，本次没有扣款。', 'A shared VPN plan is active or due to renew. No new charge was made.'),
    BILLING_DETAILS_REQUIRED: t('请先在“发票和账单”里填好开票国家。', 'First enter your country under Billing.'),
    INVALID_ABN: t('ABN 不对，请核对 11 位数字。', 'This ABN is not valid. Check its 11 digits.'),
    ABN_NEEDS_AU: t('只有澳大利亚的企业才有 ABN。', 'Only businesses in Australia have an ABN.'),
    FILE_NOT_READY: t('文件还在生成，请过一两分钟再下载。', 'The file is still being made. Try again in a minute or two.'),
    ...aiErrors(t),
    PROXY_INVALID: t('有内容没填对，没有扣款。请检查后再试。', 'Something is not filled in correctly. You were not charged. Check it and try again.'),
    PROXY_EMAIL: t('账号邮箱不对，请检查后再试。', 'The account email is not valid. Check it and try again.'),
    PROXY_CLOSED: t('代付订阅暂时不接新订单，没有扣款。', 'We are not taking new subscription payments right now. You were not charged.'),
    PROXY_PLACE: t('官方不支持这个国家或地区，我们不能代付，没有扣款。', 'The provider does not support this country or region, so we cannot pay for it. You were not charged.'),
    PROXY_NOT_CONFIRMED: t('请先确认账号是你本人的。', 'First confirm that the account is your own.'),
    PROXY_TIER_TOO_LOW: t('这一档不够付这个官方套餐，没有扣款。请换更高一档。', 'This tier does not cover that official plan. You were not charged. Choose a higher tier.'),
    PROXY_ALREADY_ACTIVE: t('这个账号已经有一个代付订阅了，没有重复扣款。', 'We already pay for this account. You were not charged again.'),
    PROXY_CHANGED: t('状态刚刚变了，页面已刷新，请核对后再操作。', 'Something has just changed. The page has been refreshed, so check before trying again.'),
    PROXY_ALREADY_PAID: t('这个月已经付给官方了，不能取消。可以停止续订，下个月就不再扣款。', 'This month has already been paid to the provider and cannot be cancelled. You can turn renewal off, and nothing is charged after it.'),
    COUPON_NOT_FOUND: t('没有这个优惠券，请检查有没有输错。', 'There is no such coupon. Check the code for typing mistakes.'),
    COUPON_EXPIRED: t('这个优惠券已经过期。', 'This coupon has expired.'),
    COUPON_NOT_YET_VALID: t('这个优惠券还没到开始使用的日期。', 'This coupon is not valid yet.'),
    COUPON_INACTIVE: t('这个优惠券已经停用。', 'This coupon is no longer in use.'),
    USAGE_LIMIT_REACHED: t('这个优惠券已经被用完了。', 'This coupon has been used up.'),
    USER_LIMIT_REACHED: t('你们公司已经用过这个优惠券了。', 'Your company has already used this coupon.'),
    MIN_PURCHASE_NOT_MET: minCents ? t(`到账金额满 ${money(minCents)} 才能用这个优惠券。`, `This coupon needs a top-up of at least ${money(minCents)}.`) : t('充值金额太少，用不了这个优惠券。', 'The amount is too low for this coupon.'),
    COUPON_TOP_UP_OVER_LIMIT: maxCents ? t(`这个优惠券一次最多到账 ${money(maxCents)}，请改小金额。`, `This coupon is for top-ups of up to ${money(maxCents)}. Choose a lower amount.`) : t('充值金额太大，用不了这个优惠券。', 'The amount is too high for this coupon.'),
    ...Object.fromEntries(['SCOPE_NOT_APPLICABLE', 'ITEM_NOT_APPLICABLE', 'COUPON_NOT_AUTHORIZED', 'COUPON_FREE_NOT_LIMITED'].map(name => [name, t('这个优惠券不能用于企业充值。', 'This coupon cannot be used for a top-up.')])),
    COUPON_PAY_TOO_LOW: t('减完以后要付的钱太少，付款页收不了，请充多一点。', 'What is left to pay is too little for a payment. Choose a higher amount.'),
    COUPON_CHANGED: t('优惠有变化，没有扣款。请核对新的金额再付。', 'The discount has changed. You were not charged. Check the new amount before paying.'),
    RATE_CHANGED: t('汇率有更新，没有扣款。请核对到账金额再付。', 'The exchange rate has been updated. You were not charged. Check the amount before paying.'),
    CURRENCY_NOT_OPEN: t('现在不能用这个币种付款，请换一个。', 'This currency cannot be used right now. Choose another one.'),
    SEATS_IN_USE: t('席位数不能少于已占用的席位。', 'The number of seats cannot be lower than the seats in use.'),
    PLAN_ALREADY_OPEN: t('这个套餐已经开通了，没有重复扣款。', 'This plan is already open. You were not charged again.'),
    OTHER_PLAN_OPEN: t('你已经开通了个人 VPN，它包含所有国家，不用再开轻量版。没有扣款。', 'Your Personal VPN is open and has every country, so you do not need Light as well. You were not charged.'),
    COUNTRY_FIXED: t('轻量版只能用开通时选的国家，下次续费时可以换。', 'Light works only in the country you chose. You can change it at the next renewal.'),
    PRICE_CHANGED: t('价格刚刚有变化，没有扣款。请看一下新的金额再确认。', 'The price has just changed. You were not charged. Check the new amount and confirm again.'),
    PLAN_SUSPENDED: t('这个套餐已暂停，请先恢复。', 'This plan is suspended. Resume it first.'),
    PLAN_NOT_SUSPENDED: t('这个套餐没有暂停，不用恢复。', 'This plan is not suspended.'),
    VPN_UNAVAILABLE: t('这个地区暂时不能用，没有扣款。请过一会儿再试，或者换个地区。', 'This region is not available right now. You were not charged. Try again later or choose another region.'),
    GATEWAY_NOT_STARTED: t('没有开始部署，冻结的钱已经退回余额，可以重试。', 'The setup did not start. The money held for it is back in your balance, so you can try again.'),
    REVOCATION_PENDING: t('旧配置还在作废中，请过一两分钟再获取。', 'The old configuration is still being removed. Try again in a minute or two.'),
    NOT_ENOUGH_HOURS: t('这款机器的小时数已经用完，请先加买。', 'There are no hours left for this Mac. Buy more first.'),
    TRAFFIC_USED_UP: t('送的流量用完了，余额也不够买更多流量，请先充值。', 'The included traffic is used up and the balance is too low for more. Please top up first.'),
    MAC_STOPPING: t('上一次关机还没清理完，工作盘还没放回来，请过一会儿再开。', 'The last shutdown is still being cleaned up and your work disk is not free yet. Try again shortly.'),
    MAC_CLEANING: again ? t(`上次关机后机器还在清理，预计 ${again} 以后可以再开。没有扣时长。`, `The machine is still being cleaned after the last shutdown. You can start again after about ${again}. No time was taken.`)
      : t('上次关机后机器还在清理，请过一会儿再开。没有扣时长。', 'The machine is still being cleaned after the last shutdown. Try again later. No time was taken.'),
    TOO_MANY_MACS: t('同时开着的 Mac 已经到上限，请先关掉一台。没有扣时长。', 'You have reached the limit of Macs on at the same time. Shut one down first. No time was taken.'),
    LEASE_ENDED: t('保留时间已过，这台 Mac 已经关机。工作盘还在，请重新开机。', 'The hold is over and this Mac has been shut down. Your work disk is kept, so start it again.'),
    PAUSE_PENDING: t('已经停止扣小时数，机器还在锁定，稍后会自动完成。', 'No more hours are taken. The machine is still being locked, which finishes by itself.'),
    DESKTOP_IN_USE: t(`${usedBy ?? '另一位同事'}正在用这台 Mac 的桌面。等对方断开后再打开。`, `${usedBy ?? 'A colleague'} is using the desktop of this Mac. Open it once they have disconnected.`),
    TOO_SOON_TO_BOOK: t('预约时间太近，来不及准备。请直接开机，或者选晚一点的时间。', 'That is too soon to prepare a machine. Start now, or choose a later time.'),
    TOO_MANY_BOOKINGS: t('预约已经到上限，请先取消一个。', 'You have reached the limit of scheduled starts. Cancel one first.'),
    BOOKING_STARTED: t('机器已经开始准备，页面已刷新，请在机器卡片上取消。', 'The machine is already being prepared. The page has been refreshed, so cancel it on the card of the Mac.'),
    MAC_AVAILABLE: t('这款机器现在有空机了，不用换。', 'This model is free again, so there is no need to change.'),
    MAC_IN_USE: t('这款机器正在使用，关机后才能换。', 'This Mac is in use. Shut it down before changing.'),
    NOT_ALLOWED: t('预约人当时没有使用云端 Mac 的授权。', 'The person who scheduled it was not allowed to use Cloud Mac at that time.'),
    START_FAILED: t('机器没有开起来。', 'The Mac could not be started.'),
    MAC_PAUSED: t('这台 Mac 已暂停，请先点“继续”。', 'This Mac is paused. Choose Resume first.'),
    MAC_NOT_RUNNING: t('这台 Mac 现在没有在运行。', 'This Mac is not running right now.'),
    MAC_BUSY: t('这台 Mac 正在处理别的操作，请过一会儿再试。', 'This Mac is busy with something else. Try again shortly.'),
    MAC_NOT_REACHABLE: t('现在连不上这台 Mac，请过一会儿再试。', 'This Mac cannot be reached right now. Try again shortly.'),
    LEGAL_CONSENT_REQUIRED: t('请先同意服务条款和隐私政策。', 'Please agree to the terms of service and the privacy policy first.'),
    LEGAL_NOT_ACCEPTED: t('没有购买，也没有扣款。要先同意服务条款和隐私政策才能买。', 'Nothing was bought or charged. You need to agree to the terms of service and the privacy policy first.'),
    LEGAL_CHANGED: t('条款有更新，请刷新页面重新确认。', 'The terms have been updated. Please reload the page and confirm again.'),
    TERMS_NOT_ACCEPTED: t('请先同意 Apple 条款。', 'Agree to the Apple terms first.'),
    TERMS_CHANGED: t('Apple 条款有更新，请重新确认。', 'The Apple terms have changed. Please confirm them again.'),
    INVALID_SSH_KEY: t('这不是有效的 SSH 公钥，请复制 .pub 文件里的整行内容。', 'This is not a valid SSH public key. Copy the whole line from your .pub file.'),
    WEAK_SSH_KEY: t('这把 RSA 公钥太短，请换成 3072 位以上，或者用 ed25519。', 'This RSA key is too short. Use 3072 bits or more, or an ed25519 key.'),
    KEY_EXISTS_OR_LIMIT: t('这把公钥已经在用，或者已经存满 5 把。', 'This key is already in use, or you already have 5 keys.'),
    MAC_UNAVAILABLE: t('这个机房现在没有这款空机，没有扣款。可以换一个机房试试。', 'No Mac of this model is free in this region right now. You were not charged. Try another region.'),
  };
  if (known[code]) return known[code];
  if (status === 0) return t('网络连接失败，请检查网络后再试。', 'Connection failed. Check your network and try again.');
  if (status === 400) return t('填写的内容不符合要求，请检查后再试。', 'Something you entered is not valid. Check it and try again.');
  if (status === 402) return t('余额不足，请先充值。', 'Your balance is too low. Please top up first.');
  if (status === 404) return t('没有找到对应的记录。', 'No matching record was found.');
  if (status === 409) return t('状态已经变化，页面已刷新，请核对后再操作。', 'Something has changed. The page has been refreshed, so please check before trying again.');
  if (status === 429) return t('操作太频繁了，请过几分钟再试。', 'Too many attempts. Please wait a few minutes and try again.');
  if (status === 503) return t('这项服务暂时不可用，请稍后再试。', 'This service is unavailable right now. Please try again later.');
  return t('没有完成，请稍后再试。', 'That did not go through. Please try again.');
}
