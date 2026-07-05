/**
 * V2Ray WS Config Generator (shared copy for mini-service)
 * تولید کانفیگ‌های V2Ray با پروتکل WebSocket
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
  const b64 = Buffer.from(json, 'utf8').toString('base64')
  return `vmess://${b64}`
}

export function buildShareURL(f: V2RayConfigFields): string {
  return f.type === 'vless' ? buildVlessURL(f) : buildVmessURL(f)
}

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
