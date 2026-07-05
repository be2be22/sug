'use client'

import { useMemo } from 'react'
import { Globe, Radio, Zap } from 'lucide-react'
import { useConfigSocket } from '@/hooks/use-config-socket'
import { StatsBar } from '@/components/admin/stats-bar'
import { GenerateForm } from '@/components/admin/generate-form'
import { ConfigList } from '@/components/admin/config-list'

export default function Home() {
  const {
    isConnected,
    configs,
    stats,
    generateConfig,
    deleteConfig,
    toggleConfig,
    error,
  } = useConfigSocket()

  const lastGenerated = useMemo(() => configs[0] ?? null, [configs])

  return (
    <main className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 glass border-b border-border/40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center glow-primary">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">
                <span className="text-gradient-primary">Suga</span> Panel
              </h1>
              <p className="text-[11px] text-muted-foreground leading-tight">
                V2Ray WebSocket Config Manager
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground glass px-3 py-1.5 rounded-full">
              <Radio
                className={`h-3 w-3 ${isConnected ? 'text-primary' : 'text-destructive'}`}
              />
              <span>WS Server: 3003</span>
            </div>
            <div
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full ${
                isConnected
                  ? 'bg-primary/15 text-primary'
                  : 'bg-destructive/15 text-destructive'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected ? 'bg-primary pulse-dot' : 'bg-destructive'
                }`}
              />
              {isConnected ? 'متصل' : 'قطع'}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Hero banner */}
        <section className="glass rounded-xl p-5 md:p-6 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              background:
                'radial-gradient(600px circle at 90% 10%, oklch(0.72 0.16 165 / 0.18), transparent 50%), radial-gradient(500px circle at 10% 90%, oklch(0.7 0.15 195 / 0.15), transparent 50%)',
            }}
          />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="h-4 w-4 text-primary" />
                <span className="text-xs uppercase tracking-wider text-primary font-semibold">
                  Real-time WebSocket
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold mb-2">
                تولید خودکار کانفیگ V2Ray با WebSocket
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                این پنل به‌صورت لحظه‌ای از طریق WebSocket به سرور suga.app متصل می‌شود
                و کانفیگ‌های VLESS/VMess با پروتکل WebSocket و TLS تولید می‌کند.
                هر کانفیگ دارای UUID منحصربه‌فرد، مسیر WS سفارشی، و قابلیت کپی یا
                اشتراک‌گذاری از طریق QR Code است.
              </p>
            </div>

            {lastGenerated && (
              <div className="glass rounded-lg p-3 min-w-[260px] max-w-full">
                <p className="text-[11px] text-muted-foreground mb-1">آخرین کانفیگ:</p>
                <p className="text-sm font-semibold truncate mb-1">{lastGenerated.name}</p>
                <p className="text-[10px] font-mono text-muted-foreground truncate">
                  {lastGenerated.uuid}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Stats */}
        <StatsBar stats={stats} isConnected={isConnected} />

        {/* Error toast */}
        {error && (
          <div className="rounded-md bg-destructive/10 border border-destructive/30 text-destructive text-sm px-4 py-2">
            {error}
          </div>
        )}

        {/* Generate form */}
        <GenerateForm onGenerate={generateConfig} busy={!isConnected} />

        {/* Config list */}
        <ConfigList
          configs={configs}
          onDelete={deleteConfig}
          onToggle={toggleConfig}
        />
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-border/40 glass">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs text-muted-foreground">
          <p>
            Suga Panel — پنل مدیریت سبک V2Ray WebSocket · متصل به{' '}
            <span className="font-mono text-foreground/80">suga.app</span>
          </p>
          <p className="text-left md:text-right">
            ساخته‌شده با Next.js 16 + Socket.IO + Prisma · سبک و بهینه
          </p>
        </div>
      </footer>
    </main>
  )
}
