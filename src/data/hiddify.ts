/**
 * Hiddify client downloads, guide route, and shared terminal proxy commands.
 * Used by both the client portal VPN view and the standalone Hiddify setup guide.
 */

export const HIDDIFY_GUIDE_PATH = '/services/enterprise/vpn/hiddify-guide/';
export const HIDDIFY_MIXED_PORT = 12334;
export const HIDDIFY_APP_STORE_URL = 'https://apps.apple.com/us/app/hiddify-proxy-vpn/id6596777532';

const HIDDIFY_RELEASE = 'https://jr-image.s3-accelerate.amazonaws.com/files/hiddify/v6.2.2.b6/';

export type HiddifyPlatform = 'mac' | 'windows' | 'ios' | 'android';

export interface HiddifyDownload {
  id: HiddifyPlatform;
  name: string;
  href: string;
  isStore?: boolean;
  altStoreHref?: string;
}

export const hiddifyDownloads: readonly HiddifyDownload[] = [
  { id: 'ios', name: 'iPhone / iPad', href: HIDDIFY_APP_STORE_URL, isStore: true },
  { id: 'android', name: 'Android', href: HIDDIFY_RELEASE + 'Hiddify-Android-arm64.apk' },
  { id: 'mac', name: 'Mac', href: HIDDIFY_RELEASE + 'Hiddify-MacOS.dmg', altStoreHref: HIDDIFY_APP_STORE_URL },
  { id: 'windows', name: 'Windows', href: HIDDIFY_RELEASE + 'Hiddify-Windows-Setup-x64.exe' },
] as const;

export const hiddifyDownloadById = (id: HiddifyPlatform): HiddifyDownload =>
  hiddifyDownloads.find(item => item.id === id)!;

export const hiddifyCommands = {
  macGatekeeper: 'xattr -cr /Applications/Hiddify.app',
  unixSession: [
    `export HTTP_PROXY="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    `export HTTPS_PROXY="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    `export http_proxy="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    `export https_proxy="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    `export ALL_PROXY="socks5h://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    'export NO_PROXY="localhost,127.0.0.1,::1,.local"',
  ].join('\n'),
  unixProfile: [
    'proxy_on() {',
    `  export HTTP_PROXY="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    `  export HTTPS_PROXY="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    '  export http_proxy="$HTTP_PROXY"',
    '  export https_proxy="$HTTPS_PROXY"',
    `  export ALL_PROXY="socks5h://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    '  export NO_PROXY="localhost,127.0.0.1,::1,.local"',
    `  echo "Proxy ON (127.0.0.1:${HIDDIFY_MIXED_PORT})"`,
    '}',
    '',
    'proxy_off() {',
    '  unset HTTP_PROXY HTTPS_PROXY http_proxy https_proxy ALL_PROXY NO_PROXY no_proxy',
    '  echo "Proxy OFF"',
    '}',
  ].join('\n'),
  unixReload: 'source ~/.zshrc && proxy_on',
  pwshSet: [
    `$env:HTTP_PROXY="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    `$env:HTTPS_PROXY="http://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    `$env:ALL_PROXY="socks5h://127.0.0.1:${HIDDIFY_MIXED_PORT}"`,
    '$env:NO_PROXY="localhost,127.0.0.1"',
  ].join('\n'),
  pwshUnset: 'Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:ALL_PROXY, Env:NO_PROXY -ErrorAction SilentlyContinue',
  cmdSet: [
    `set HTTP_PROXY=http://127.0.0.1:${HIDDIFY_MIXED_PORT}`,
    `set HTTPS_PROXY=http://127.0.0.1:${HIDDIFY_MIXED_PORT}`,
    `set ALL_PROXY=socks5h://127.0.0.1:${HIDDIFY_MIXED_PORT}`,
    'set NO_PROXY=localhost,127.0.0.1',
  ].join('\n'),
  cmdUnset: [
    'set HTTP_PROXY=',
    'set HTTPS_PROXY=',
    'set ALL_PROXY=',
    'set NO_PROXY=',
  ].join('\n'),
  checkIp: 'curl -s https://api.ipify.org',
  checkAnthropic: 'curl -I https://api.anthropic.com',
} as const;
