/**
 * WebSocket Mini-Service for Suga V2Ray WS Config Admin Panel
 *
 * وظایف:
 *  - دریافت درخواست `generate-config` از کلاینت
 *  - تولید UUID، ساخت کانفیگ، ذخیره در دیتابیس
 *  - انتشار رویداد لحظه‌ای `config-generated` به کلاینت
 *  - انتشار رویداد `config-list-updated` به همه برای sync لیست
 *  - انتشار آمار لحظه‌ای `stats-update` هر ۵ ثانیه
 *  - مدیریت رویداد `delete-config`
 *
 * پورت: 3003
 */

import { createServer } from 'http'
import { Server } from 'socket.io'
import { PrismaClient } from '@prisma/client'
import { createConfig, buildShareURL, type ConfigType } from './v2ray.js'
import { getSystemStats, type SystemStats } from './system-stats.js'

const db = new PrismaClient()
const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000,
})

const PORT = 3003

const STATS_INTERVAL_MS = 3000

interface StatsPayload {
  total: number
  active: number
  disabled: number
  totalBytes: string
  timestamp: string
  system: SystemStats
}

interface GenerateConfigPayload {
  name?: string
  type?: ConfigType
  path?: string
  port?: number
}

interface ConfigDTO {
  id: string
  name: string
  uuid: string
  type: string
  address: string
  port: number
  path: string
  sni: string
  host: string
  encryption: string
  security: string
  alterId: number
  enabled: boolean
  shareUrl: string
  usedBytes: string
  lastUsedAt: string | null
  createdAt: string
}

function toDTO(c: any): ConfigDTO {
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

async function broadcastList() {
  const configs = await db.config.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  io.emit('config-list-updated', configs.map(toDTO))
}

async function computeStats(): Promise<StatsPayload> {
  const [total, active, disabled, sumBytesAgg, system] = await Promise.all([
    db.config.count(),
    db.config.count({ where: { enabled: true } }),
    db.config.count({ where: { enabled: false } }),
    db.config.aggregate({ _sum: { usedBytes: true } }),
    getSystemStats(),
  ])
  return {
    total,
    active,
    disabled,
    totalBytes: (sumBytesAgg._sum.usedBytes ?? BigInt(0)).toString(),
    timestamp: new Date().toISOString(),
    system,
  }
}

async function broadcastStats() {
  try {
    const stats = await computeStats()
    io.emit('stats-update', stats)
  } catch (e) {
    console.error('[stats] error:', e)
  }
}

io.on('connection', (socket) => {
  console.log(`[ws] client connected: ${socket.id}`)

  // ارسال لیست فعلی به محض اتصال
  ;(async () => {
    try {
      const configs = await db.config.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
      })
      socket.emit('config-list-updated', configs.map(toDTO))
      socket.emit('stats-update', await computeStats())
    } catch (e) {
      console.error('[init-list] error:', e)
    }
  })()

  // درخواست تولید کانفیگ جدید
  socket.on(
    'generate-config',
    async (payload: GenerateConfigPayload, ack?: (r: any) => void) => {
      try {
        const name =
          (payload.name && payload.name.trim()) ||
          `suga-${Math.random().toString(36).slice(2, 8)}`
        const type: ConfigType = payload.type === 'vmess' ? 'vmess' : 'vless'
        const path = payload.path && payload.path.trim() ? payload.path : '/ws'
        const port =
          payload.port && Number.isInteger(payload.port) ? payload.port : 443

        const fields = createConfig(name, {
          type,
          path,
          port,
          address: 'suga.app',
          sni: 'suga.app',
          host: 'suga.app',
          security: 'tls',
        })

        const created = await db.config.create({
          data: {
            name: fields.name,
            uuid: fields.uuid,
            type: fields.type,
            address: fields.address,
            port: fields.port,
            path: fields.path,
            sni: fields.sni,
            host: fields.host,
            encryption: fields.encryption,
            security: fields.security,
            alterId: fields.alterId,
            enabled: true,
          },
        })

        const dto = toDTO(created)
        // تایید به فرستنده
        if (ack) ack({ ok: true, config: dto })
        // انتشار به همه
        io.emit('config-generated', dto)
        await broadcastList()
        await broadcastStats()
        console.log(`[ws] generated config ${created.id} (${type}/${name})`)
      } catch (e: any) {
        console.error('[generate-config] error:', e)
        if (ack) ack({ ok: false, error: e?.message ?? 'unknown error' })
        socket.emit('config-error', {
          message: e?.message ?? 'unknown error',
        })
      }
    }
  )

  // حذف کانفیگ
  socket.on('delete-config', async (payload: { id: string }, ack?: (r: any) => void) => {
    try {
      if (!payload?.id) throw new Error('id required')
      await db.config.delete({ where: { id: payload.id } })
      if (ack) ack({ ok: true })
      io.emit('config-deleted', { id: payload.id })
      await broadcastList()
      await broadcastStats()
      console.log(`[ws] deleted config ${payload.id}`)
    } catch (e: any) {
      console.error('[delete-config] error:', e)
      if (ack) ack({ ok: false, error: e?.message ?? 'unknown error' })
    }
  })

  // toggle enable/disable
  socket.on(
    'toggle-config',
    async (payload: { id: string; enabled: boolean }, ack?: (r: any) => void) => {
      try {
        if (!payload?.id) throw new Error('id required')
        const updated = await db.config.update({
          where: { id: payload.id },
          data: { enabled: payload.enabled },
        })
        if (ack) ack({ ok: true, config: toDTO(updated) })
        io.emit('config-updated', toDTO(updated))
        await broadcastList()
        await broadcastStats()
      } catch (e: any) {
        console.error('[toggle-config] error:', e)
        if (ack) ack({ ok: false, error: e?.message ?? 'unknown error' })
      }
    }
  )

  // ثبت استفاده از کانفیگ (شبیه‌سازی انتقال دیتا)
  socket.on(
    'register-usage',
    async (payload: { id: string; bytes: number }, ack?: (r: any) => void) => {
      try {
        if (!payload?.id) throw new Error('id required')
        const bytes = Math.max(0, Math.floor(Number(payload.bytes) || 0))
        const updated = await db.config.update({
          where: { id: payload.id },
          data: {
            usedBytes: { increment: bytes },
            lastUsedAt: new Date(),
          },
        })
        if (ack) ack({ ok: true, usedBytes: updated.usedBytes.toString() })
      } catch (e: any) {
        console.error('[register-usage] error:', e)
        if (ack) ack({ ok: false, error: e?.message ?? 'unknown error' })
      }
    }
  )

  socket.on('disconnect', () => {
    console.log(`[ws] client disconnected: ${socket.id}`)
  })

  socket.on('error', (err) => {
    console.error(`[ws] socket error (${socket.id}):`, err)
  })
})

// تایمر انتشار آمار به همه
const statsTimer = setInterval(broadcastStats, STATS_INTERVAL_MS)

httpServer.listen(PORT, () => {
  console.log(`[config-ws] WebSocket server running on port ${PORT}`)
})

process.on('SIGTERM', () => {
  clearInterval(statsTimer)
  console.log('[config-ws] SIGTERM, closing...')
  httpServer.close(() => process.exit(0))
})
process.on('SIGINT', () => {
  clearInterval(statsTimer)
  console.log('[config-ws] SIGINT, closing...')
  httpServer.close(() => process.exit(0))
})
