'use client'

import { Activity, Cpu, Database, Gauge, MemoryStick, ShieldCheck, Wifi } from 'lucide-react'
import { Card } from '@/components/ui/card'
import type { Stats } from '@/hooks/use-config-socket'

function formatBytes(b: number): string {
  if (!b || b < 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let v = b
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v >= 10 ? 1 : 2)} ${units[i]}`
}

function formatUptime(seconds: number): string {
  if (!seconds || seconds < 0) return '—'
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

interface StatsBarProps {
  stats: Stats | null
  isConnected: boolean
}

export function StatsBar({ stats, isConnected }: StatsBarProps) {
  const memUsage = stats?.system?.memory?.usage ?? 0
  const cpuUsage = stats?.system?.cpu?.usage ?? 0
  const memUsed = stats?.system?.memory?.used ?? 0
  const memTotal = stats?.system?.memory?.total ?? 0
  const cpuCores = stats?.system?.cpu?.cores ?? 0
  const cpuModel = stats?.system?.cpu?.model ?? ''
  const loadAvg1 = stats?.system?.cpu?.loadAvg1 ?? 0
  const uptime = stats?.system?.cpu?.uptime ?? 0

  const items = [
    {
      label: 'وضعیت اتصال',
      value: isConnected ? 'متصل' : 'قطع',
      sub: 'WebSocket 3003',
      icon: Wifi,
      tone: isConnected ? 'primary' : 'destructive',
      pulse: isConnected,
    },
    {
      label: 'کل کانفیگ‌ها',
      value: stats?.total?.toString() ?? '—',
      sub: 'مجموع',
      icon: Database,
      tone: 'neutral',
    },
    {
      label: 'فعال',
      value: stats?.active?.toString() ?? '—',
      sub: 'روشن',
      icon: ShieldCheck,
      tone: 'primary',
    },
    {
      label: 'غیرفعال',
      value: stats?.disabled?.toString() ?? '—',
      sub: 'خاموش',
      icon: Activity,
      tone: 'muted',
    },
    {
      label: 'ترافیک کل',
      value: formatBytes(Number(stats?.totalBytes ?? '0')),
      sub: 'انتقال‌یافته',
      icon: Gauge,
      tone: 'accent',
    },
  ]

  // کاردهای سیستم (CPU و RAM) با نمایش نوار پیشرفت
  const systemCards = [
    {
      label: 'مصرف CPU',
      value: `${cpuUsage.toFixed(1)}%`,
      sub: `${cpuCores} هسته · Load ${loadAvg1.toFixed(2)} · ${formatUptime(uptime)}`,
      detail: cpuModel,
      icon: Cpu,
      tone: cpuUsage > 80 ? 'destructive' : cpuUsage > 50 ? 'accent' : 'primary',
      progress: cpuUsage,
    },
    {
      label: 'مصرف RAM',
      value: `${memUsage.toFixed(1)}%`,
      sub: `${formatBytes(memUsed)} / ${formatBytes(memTotal)}`,
      detail: `آزاد: ${formatBytes(stats?.system?.memory?.free ?? 0)}`,
      icon: MemoryStick,
      tone: memUsage > 80 ? 'destructive' : memUsage > 50 ? 'accent' : 'primary',
      progress: memUsage,
    },
  ]

  return (
    <div className="space-y-3">
      {/* کاردهای اصلی */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {items.map((it) => (
          <Card
            key={it.label}
            className="glass p-4 flex items-center gap-3 transition-colors hover:bg-white/[0.06]"
          >
            <div
              className={[
                'h-10 w-10 rounded-lg flex items-center justify-center shrink-0 relative',
                it.tone === 'primary' && 'bg-primary/15 text-primary',
                it.tone === 'accent' && 'bg-accent text-accent-foreground',
                it.tone === 'destructive' && 'bg-destructive/15 text-destructive',
                it.tone === 'muted' && 'bg-muted text-muted-foreground',
                it.tone === 'neutral' && 'bg-secondary text-secondary-foreground',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <it.icon className="h-5 w-5" />
              {it.pulse && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-primary pulse-dot" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground truncate">{it.label}</p>
              <p className="text-lg font-bold tracking-tight truncate">{it.value}</p>
              {it.sub && (
                <p className="text-[10px] text-muted-foreground/70 truncate">{it.sub}</p>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* کاردهای سیستم: CPU و RAM با progress bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {systemCards.map((it) => (
          <Card
            key={it.label}
            className="glass p-4 transition-colors hover:bg-white/[0.05]"
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className={[
                  'h-10 w-10 rounded-lg flex items-center justify-center shrink-0',
                  it.tone === 'primary' && 'bg-primary/15 text-primary',
                  it.tone === 'accent' && 'bg-accent text-accent-foreground',
                  it.tone === 'destructive' && 'bg-destructive/15 text-destructive',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <it.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs text-muted-foreground truncate">{it.label}</p>
                  <p className="text-xl font-bold tracking-tight tabular-nums">
                    {it.value}
                  </p>
                </div>
                <p className="text-[11px] text-muted-foreground/80 truncate font-mono">
                  {it.sub}
                </p>
              </div>
            </div>

            {/* نوار پیشرفت مصرف */}
            <div className="relative h-2 rounded-full bg-muted/60 overflow-hidden">
              <div
                className={[
                  'absolute inset-y-0 right-0 rounded-full transition-all duration-500',
                  it.tone === 'primary' && 'bg-primary',
                  it.tone === 'accent' && 'bg-yellow-500',
                  it.tone === 'destructive' && 'bg-destructive',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ width: `${Math.min(100, Math.max(0, it.progress))}%` }}
              />
            </div>

            {it.detail && (
              <p
                className="text-[10px] text-muted-foreground/60 mt-2 truncate font-mono"
                title={it.detail}
              >
                {it.detail}
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  )
}
