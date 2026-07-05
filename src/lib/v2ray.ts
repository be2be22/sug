/**
 * V2Ray WS Config Generator
 * تولید کانفیگ‌های V2Ray با پروتکل WebSocket
 *
 * پشتیبانی از:
 *  - vless:// URL scheme
 *  - vmess:// URL scheme (base64 JSON)
 *  - JSON config برای V2Ray core
 */

import { randomUUID } from 'crypto'

export type ConfigType = 'vless' | 'vmess'

export interface V2RayConfigFields {
  name: string
  uuid: string
  type: ConfigType
  address: string
  port: number
  path: string
  sni: string
  host: string
  encryption: string
  security: string
  alterId: number
}

export const DEFAULT_FIELDS: Omit<V2RayConfigFields, 'name' | 'uuid'> = {
  type: 'vless',
  address: 'suga.app',
  port: 443,
  path: '/ws',
  sni: 'suga.app',
  host: 'suga.app',
  encryption: 'none',
  security: 'tls',
  alterId: 0,
}

export function generateUUID(): string {
  return randomUUID()
}

/**
 * تولید URL کانفیگ VLESS
 * Example: vless://uuid@suga.app:443?encryption=none&security=tls&type=ws&host=suga.app&path=%2Fws&sni=suga.app#name
 */
export function buildVlessURL(f: V2RayConfigFields): string {
  const params = new URLSearchParams({
    encryption: f.encryption,
    security: f.security,
    type: 'ws',
    host: f.host,
    path: f.path,
    sni: f.sni,
  })
  if (f.security === 'tls') {
    params.set('fp', 'chrome')
    params.set('alpn', 'h2,http/1.1')
  }
  const tag = encodeURIComponent(f.name)
  return `vless://${f.uuid}@${f.address}:${f.port}?${params.toString()}#${tag}`
}

/**
 * تولید URL کانفیگ VMess (base64-encoded JSON)
 * Example: vmess://eyJ2IjoiMiIsImFkZCI6...
 */
export function buildVmessURL(f: V2RayConfigFields): string {
  const payload = {
    v: '2',
    ps: f.name,
    add: f.address,
    port: String(f.port),
    id: f.uuid,
    aid: String(f.alterId),
    scy: 'auto',
    net: 'ws',
    type: 'none',
    host: f.host,
    path: f.path,
    tls: f.security === 'tls' ? 'tls' : '',
    sni: f.sni,
    alpn: f.security === 'tls' ? 'h2,http/1.1' : '',
    fp: 'chrome',
  }
  const json = JSON.stringify(payload)
  // Base64url بدون padding
  const b64 = Buffer.from(json, 'utf8').toString('base64')
  return `vmess://${b64}`
}

/**
 * تولید URL اشتراک‌گذاری کانفیگ
 */
export function buildShareURL(f: V2RayConfigFields): string {
  return f.type === 'vless' ? buildVlessURL(f) : buildVmessURL(f)
}

/**
 * ساخت یک کانفیگ کامل با UUID تصادفی
 */
export function createConfig(
  name: string,
  overrides: Partial<V2RayConfigFields> = {}
): V2RayConfigFields {
  return {
    ...DEFAULT_FIELDS,
    name,
    uuid: generateUUID(),
    ...overrides,
  }
}

/**
 * ساخت JSON کامل V2Ray برای کانفیگ‌های خروجی (برای V2Ray core)
 * این یک outbound آماده برای V2Ray engine است
 */
export function buildV2RayOutboundJSON(f: V2RayConfigFields) {
  const base: any = {
    tag: `proxy-${f.name.replace(/\s+/g, '-')}`,
    protocol: f.type,
    settings: {
      vnext:
        f.type === 'vless'
          ? [
              {
                address: f.address,
                port: f.port,
                users: [
                  {
                    id: f.uuid,
                    encryption: f.encryption,
                    alterId: f.alterId,
                    security: f.type === 'vmess' ? 'auto' : undefined,
                  },
                ],
              },
            ]
          : [],
      servers:
        f.type === 'vmess'
          ? [
              {
                address: f.address,
                port: f.port,
                users: [
                  {
                    id: f.uuid,
                    alterId: f.alterId,
                    security: 'auto',
                  },
                ],
              },
            ]
          : [],
    },
    streamSettings: {
      network: 'ws',
      security: f.security,
      tlsSettings:
        f.security === 'tls'
          ? {
              serverName: f.sni,
              allowInsecure: false,
              fingerprint: 'chrome',
              alpn: ['h2', 'http/1.1'],
            }
          : undefined,
      wsSettings: {
        path: f.path,
        headers: { Host: f.host },
      },
    },
  }
  return base
}
