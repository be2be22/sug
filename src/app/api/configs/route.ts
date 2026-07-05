import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { buildShareURL, type ConfigType } from '@/lib/v2ray'
import { randomUUID } from 'crypto'

function toDTO(c: any) {
  const fields = {
    name: c.name,
    uuid: c.uuid,
    type: c.type as ConfigType,
    address: c.address,
    port: c.port,
    path: c.path,
    sni: c.sni,
    host: c.host,
    encryption: c.encryption,
    security: c.security,
    alterId: c.alterId,
  }
  return {
    id: c.id,
    ...fields,
    enabled: c.enabled,
    shareUrl: buildShareURL(fields as any),
    usedBytes: c.usedBytes?.toString() ?? '0',
    lastUsedAt: c.lastUsedAt ? c.lastUsedAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
  }
}

// GET /api/configs - لیست همه کانفیگ‌ها
export async function GET() {
  try {
    const configs = await db.config.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    })
    return NextResponse.json({ ok: true, data: configs.map(toDTO) })
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? 'server error' },
      { status: 500 }
    )
  }
}

// POST /api/configs - ساخت کانفیگ جدید
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const name =
      (body.name && String(body.name).trim()) ||
      `suga-${Math.random().toString(36).slice(2, 8)}`
    const type: ConfigType = body.type === 'vmess' ? 'vmess' : 'vless'
    const path = body.path && String(body.path).trim() ? String(body.path) : '/ws'
    const port =
      body.port && Number.isInteger(Number(body.port))
        ? Number(body.port)
        : 443

    const created = await db.config.create({
      data: {
        name,
        uuid: randomUUID(),
        type,
        address: 'suga.app',
        port,
        path,
        sni: 'suga.app',
        host: 'suga.app',
        encryption: 'none',
        security: 'tls',
        alterId: 0,
        enabled: true,
      },
    })
    return NextResponse.json({ ok: true, data: toDTO(created) })
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? 'server error' },
      { status: 500 }
    )
  }
}
