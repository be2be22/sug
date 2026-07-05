/**
 * System Resource Monitor
 * محاسبه دقیق مصرف CPU و RAM سرور
 *
 * CPU: با نمونه‌برداری دوگانه از os.cpus() در بازه‌ی زمانی کوتاه
 * RAM: با استفاده از os.totalmem() و os.freemem()
 * Load Average: میانگین بار سیستم (Unix-like)
 */

import os from 'os'

export interface SystemStats {
  cpu: {
    usage: number // درصد کلی 0-100
    cores: number
    model: string
    loadAvg1: number
    loadAvg5: number
    loadAvg15: number
    uptime: number
  }
  memory: {
    total: number // bytes
    free: number // bytes
    used: number // bytes
    usage: number // درصد 0-100
  }
}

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
  const usage = (usedDiff / totalDiff) * 100
  // clamp 0-100
  return Math.max(0, Math.min(100, usage))
}

/**
 * نمونه‌برداری غیرهمزمان از CPU در یک بازه‌ی زمانی کوتاه
 * برای محاسبه‌ی درصد مصرف لحظه‌ای
 */
export async function sampleCpuUsage(intervalMs = 500): Promise<number> {
  const t1 = getCpuTimes()
  await new Promise((r) => setTimeout(r, intervalMs))
  const t2 = getCpuTimes()
  return calcCpuUsage(t1, t2)
}

export function getMemoryStats() {
  const total = os.totalmem()
  const free = os.freemem()
  const used = total - free
  const usage = total > 0 ? (used / total) * 100 : 0
  return { total, free, used, usage }
}

export function getCpuInfo() {
  const cpus = os.cpus()
  const model = cpus[0]?.model ?? 'Unknown CPU'
  const cores = cpus.length
  return { model, cores }
}

export function getLoadAvg(): [number, number, number] {
  const la = os.loadavg()
  return [la[0] || 0, la[1] || 0, la[2] || 0]
}

export async function getSystemStats(): Promise<SystemStats> {
  const usage = await sampleCpuUsage(400)
  const cpuInfo = getCpuInfo()
  const memory = getMemoryStats()
  const load = getLoadAvg()
  return {
    cpu: {
      usage,
      cores: cpuInfo.cores,
      model: cpuInfo.model,
      loadAvg1: load[0],
      loadAvg5: load[1],
      loadAvg15: load[2],
      uptime: os.uptime(),
    },
    memory,
  }
}
