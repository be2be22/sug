import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import os from 'os'

interface CpuTimes {
  user: number
  nice: number
  sys: number
  idle: number
  irq: number
}

function getCpuTimes(): CpuTimes {
  const cpus = os.cpus()
  const total: CpuTimes = { user: 0, nice: 0, sys: 0, idle: 0, irq: 0 }
  for (const c of cpus) {
    total.user += c.times.user
    total.nice += c.times.nice
    total.sys += c.times.sys
    total.idle += c.times.idle
    total.irq += c.times.irq
  }
  return total
}

function calcCpuUsage(t1: CpuTimes, t2: CpuTimes): number {
  const total1 = t1.user + t1.nice + t1.sys + t1.idle + t1.irq
  const total2 = t2.user + t2.nice + t2.sys + t2.idle + t2.irq
  const totalDiff = total2 - total1
  if (totalDiff <= 0) return 0
  const idleDiff = t2.idle - t1.idle
  const usedDiff = totalDiff - idleDiff
  return Math.max(0, Math.min(100, (usedDiff / totalDiff) * 100))
}

async function sampleCpuUsage(intervalMs = 400): Promise<number> {
  const t1 = getCpuTimes()
  await new Promise((r) => setTimeout(r, intervalMs))
  const t2 = getCpuTimes()
  return calcCpuUsage(t1, t2)
}

async function getSystemStats() {
  const usage = await sampleCpuUsage(400)
  const cpus = os.cpus()
  const total = os.totalmem()
  const free = os.freemem()
  const used = total - free
  const load = os.loadavg()
  return {
    cpu: {
      usage,
      cores: cpus.length,
      model: cpus[0]?.model ?? 'Unknown CPU',
      loadAvg1: load[0] || 0,
      loadAvg5: load[1] || 0,
      loadAvg15: load[2] || 0,
      uptime: os.uptime(),
    },
    memory: {
      total,
      free,
      used,
      usage: total > 0 ? (used / total) * 100 : 0,
    },
  }
}

// GET /api/stats - آمار کلی پنل + سیستم
export async function GET() {
  try {
    const [total, active, disabled, sumBytesAgg, system] = await Promise.all([
      db.config.count(),
      db.config.count({ where: { enabled: true } }),
      db.config.count({ where: { enabled: false } }),
      db.config.aggregate({ _sum: { usedBytes: true } }),
      getSystemStats(),
    ])
    return NextResponse.json({
      ok: true,
      data: {
        total,
        active,
        disabled,
        totalBytes: (sumBytesAgg._sum.usedBytes ?? BigInt(0)).toString(),
        timestamp: new Date().toISOString(),
        system,
      },
    })
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? 'server error' },
      { status: 500 }
    )
  }
}
