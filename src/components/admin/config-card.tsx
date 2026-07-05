'use client'

import { useState } from 'react'
import {
  Check,
  Copy,
  Download,
  QrCode,
  Trash2,
  Power,
  PowerOff,
  Clock,
  Database,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { QRCode } from './qr-code'
import { toast } from 'sonner'
import type { ConfigDTO } from '@/hooks/use-config-socket'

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

function timeAgo(iso: string | null): string {
  if (!iso) return 'هرگز'
  const d = new Date(iso).getTime()
  const now = Date.now()
  const diff = Math.max(0, now - d)
  const sec = Math.floor(diff / 1000)
  if (sec < 60) return 'هم‌اکنون'
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min} دقیقه پیش`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} ساعت پیش`
  const day = Math.floor(hr / 24)
  return `${day} روز پیش`
}

interface ConfigCardProps {
  config: ConfigDTO
  onDelete: (id: string) => Promise<void>
  onToggle: (id: string, enabled: boolean) => Promise<void>
}

export function ConfigCard({ config, onDelete, onToggle }: ConfigCardProps) {
  const [copied, setCopied] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(config.shareUrl)
      setCopied(true)
      toast.success('لینک کانفیگ کپی شد')
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error('کپی ناموفق بود')
    }
  }

  const handleDownload = () => {
    const blob = new Blob(
      [JSON.stringify(
        {
          name: config.name,
          type: config.type,
          server: config.address,
          port: config.port,
          uuid: config.uuid,
          path: config.path,
          host: config.host,
          sni: config.sni,
          security: config.security,
          encryption: config.encryption,
          alterId: config.alterId,
          shareUrl: config.shareUrl,
        },
        null,
        2
      )],
      { type: 'application/json' }
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${config.name || 'suga-config'}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('فایل کانفیگ دانلود شد')
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await onDelete(config.id)
      toast.success('کانفیگ حذف شد')
    } catch (e: any) {
      toast.error(e?.message ?? 'حذف ناموفق بود')
    } finally {
      setBusy(false)
    }
  }

  const handleToggle = async () => {
    setBusy(true)
    try {
      await onToggle(config.id, !config.enabled)
      toast.success(config.enabled ? 'کانفیگ غیرفعال شد' : 'کانفیگ فعال شد')
    } catch (e: any) {
      toast.error(e?.message ?? 'تغییر وضعیت ناموفق بود')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="glass p-4 hover:bg-white/[0.05] transition-colors">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-semibold truncate">{config.name}</h4>
            <Badge
              variant="outline"
              className={
                config.enabled
                  ? 'border-primary/40 text-primary bg-primary/10'
                  : 'border-muted text-muted-foreground bg-muted/30'
              }
            >
              {config.enabled ? 'فعال' : 'غیرفعال'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground font-mono truncate">
            {config.uuid}
          </p>
        </div>
        <Badge variant="secondary" className="font-mono shrink-0">
          {config.type.toUpperCase()}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs mb-3">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <span className="text-foreground/60">سرور:</span>
          <span className="font-mono truncate">{config.address}</span>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <span className="text-foreground/60">پورت:</span>
          <span className="font-mono">{config.port}</span>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <span className="text-foreground/60">مسیر:</span>
          <span className="font-mono truncate">{config.path}</span>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <span className="text-foreground/60">امنیت:</span>
          <span className="font-mono">{config.security}</span>
        </div>
      </div>

      <div className="rounded-md bg-background/40 border border-border/40 px-3 py-2 mb-3">
        <p className="text-xs text-muted-foreground mb-1">لینک اشتراک:</p>
        <p className="text-xs font-mono break-all text-foreground/90 max-h-12 overflow-hidden">
          {config.shareUrl}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 mb-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {timeAgo(config.lastUsedAt)}
        </span>
        <span className="flex items-center gap-1">
          <Database className="h-3 w-3" />
          {formatBytes(config.usedBytes)}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="default"
          onClick={handleCopy}
          className="bg-primary/90 hover:bg-primary text-primary-foreground"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          کپی لینک
        </Button>

        <Dialog open={qrOpen} onOpenChange={setQrOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="secondary">
              <QrCode className="h-3.5 w-3.5" />
              QR
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xs">
            <DialogHeader>
              <DialogTitle className="text-center">{config.name}</DialogTitle>
            </DialogHeader>
            <div className="flex justify-center p-4 bg-white rounded-lg">
              <QRCode value={config.shareUrl} size={224} />
            </div>
            <p className="text-center text-xs text-muted-foreground">
              این QR Code را در V2Ray/NapsternetV/V2RayN اسکن کنید
            </p>
          </DialogContent>
        </Dialog>

        <Button size="sm" variant="secondary" onClick={handleDownload}>
          <Download className="h-3.5 w-3.5" />
          JSON
        </Button>

        <Button
          size="sm"
          variant="secondary"
          onClick={handleToggle}
          disabled={busy}
          className={config.enabled ? 'text-amber-400' : 'text-primary'}
        >
          {config.enabled ? <PowerOff className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
          {config.enabled ? 'غیرفعال' : 'فعال'}
        </Button>

        <Button
          size="sm"
          variant="ghost"
          onClick={handleDelete}
          disabled={busy}
          className="text-destructive hover:text-destructive hover:bg-destructive/10 mr-auto"
        >
          <Trash2 className="h-3.5 w-3.5" />
          حذف
        </Button>
      </div>
    </Card>
  )
}
