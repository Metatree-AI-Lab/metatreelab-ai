/** Which way an address goes, by the rules of the desktop app. Only for the try-it part of the feature pages. */
export type Mode = 'smart' | 'travel';
export type Way = { direct: boolean; why: 'lan' | 'chinese' | 'named' | 'all' | 'other' };

// A few well-known names of the public list the app uses, so the answer is right for what people type first.
const chinese = ['baidu.com', 'qq.com', 'weixin.qq.com', 'taobao.com', 'tmall.com', 'jd.com', 'alipay.com', 'aliyun.com', 'bilibili.com', 'zhihu.com', 'weibo.com', '163.com', 'douyin.com', 'xiaohongshu.com', 'dingtalk.com', 'feishu.cn', 'meituan.com', 'ctrip.com'];
const named = ['anthropic.com', 'claude.ai', 'openai.com', 'chatgpt.com', 'googleapis.com', 'github.com', 'githubusercontent.com'];
const under = (host: string, names: string[]) => names.some(name => host === name || host.endsWith('.' + name));

/** The host in what somebody typed, or null when there is none. */
export function hostOf(text: string): string | null {
  const value = text.trim().toLowerCase();
  if (!value || /\s/.test(value)) return null;
  try {
    const { hostname } = new URL(/^[a-z]+:\/\//.test(value) ? value : 'https://' + value);
    return hostname === 'localhost' || /^[^.].*\.[a-z0-9-]+$/.test(hostname) ? hostname : null;
  } catch { return null; }
}

export function wayOf(host: string, mode: Mode): Way {
  if (host === 'localhost' || host.endsWith('.local') || /^(127|10)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(host)) return { direct: true, why: 'lan' };
  if (mode === 'travel') return { direct: false, why: 'all' };
  if (under(host, named)) return { direct: false, why: 'named' };
  if (host.endsWith('.cn') || under(host, chinese)) return { direct: true, why: 'chinese' };
  return { direct: false, why: 'other' };
}
