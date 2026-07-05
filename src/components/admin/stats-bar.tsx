'use client'

import { Activity, Database, Gauge, ShieldCheck, Wifi } from 'lucide-react'
import { Card } from '@/components/ui/card'
import type { Stats } from '@/hooks/use-config-socket'

function formatBytes(b: string | number): string {
  const n = typeof b === 'string' ? Number(b) : b
  if (!n || n < 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let v = n
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v >= 10 ? 0 : 1)} ${units[i]}`
}

interface StatsBarProps {
  stats: Stats | null
  isConnected: boolean
}

export function StatsBar({ stats, isConnected }: StatsBarProps) {
  const items = [
    {
      label: 'وضعیت اتصال',
      value: isConnected ? 'متصل' : 'قطع',
      icon: Wifi,
      tone: isConnected ? 'primary' : 'destructive',
      pulse: isConnected,
    },
    {
      label: 'کل کانفیگ‌ها',
      value: stats?.total?.toString() ?? '—',
      icon: Database,
      tone: 'neutral',
    },
    {
      label: 'فعال',
      value: stats?.active?.toString() ?? '—',
      icon: ShieldCheck,
      tone: 'primary',
    },
    {
      label: 'غیرفعال',
      value: stats?.disabled?.toString() ?? '—',
      icon: Activity,
      tone: 'muted',
    },
    {
      label: 'ترافیک کل',
      value: formatBytes(stats?.totalBytes ?? '0'),
      icon: Gauge,
      tone: 'accent',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
      {items.map((it) => (
        <Card
          key={it.label}
          className="glass p-4 flex items-center gap-3 transition-colors hover:bg-white/[0.06]"
        >
          <div
            className={[
              'h-10 w-10 rounded-lg flex items-center justify-center shrink-0',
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
              <span className="absolute -mt-7 ml-6 h-2.5 w-2.5 rounded-full bg-primary pulse-dot" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground truncate">{it.label}</p>
            <p className="text-lg font-bold tracking-tight truncate">{it.value}</p>
          </div>
        </Card>
      ))}
    </div>
  )
}
