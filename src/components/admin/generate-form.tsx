'use client'

import { useState } from 'react'
import { Loader2, Sparkles, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { toast } from 'sonner'

interface GenerateFormProps {
  onGenerate: (payload: {
    name?: string
    type?: 'vless' | 'vmess'
    path?: string
    port?: number
  }) => Promise<void>
  busy?: boolean
}

export function GenerateForm({ onGenerate, busy }: GenerateFormProps) {
  const [name, setName] = useState('')
  const [type, setType] = useState<'vless' | 'vmess'>('vless')
  const [path, setPath] = useState('/ws')
  const [port, setPort] = useState('443')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const portNum = parseInt(port, 10)
      await onGenerate({
        name: name.trim() || undefined,
        type,
        path: path.trim() || undefined,
        port: Number.isFinite(portNum) ? portNum : undefined,
      })
      toast.success('کانفیگ جدید ساخته شد')
      setName('')
    } catch (err: any) {
      toast.error(err?.message ?? 'خطا در ساخت کانفیگ')
    } finally {
      setSubmitting(false)
    }
  }

  const isBusy = busy || submitting

  return (
    <Card className="glass p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="h-8 w-8 rounded-md bg-primary/15 text-primary flex items-center justify-center">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold">تولید کانفیگ جدید</h3>
          <p className="text-xs text-muted-foreground">
            ساخت خودکار کانفیگ V2Ray WebSocket متصل به سرور suga.app
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="cfg-name" className="text-xs">نام (اختیاری)</Label>
            <Input
              id="cfg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً user-001"
              disabled={isBusy}
              className="bg-input/50"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">پروتکل</Label>
            <Select
              value={type}
              onValueChange={(v) => setType(v as 'vless' | 'vmess')}
              disabled={isBusy}
            >
              <SelectTrigger className="bg-input/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vless">VLESS (پیشنهادی)</SelectItem>
                <SelectItem value="vmess">VMess</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cfg-path" className="text-xs">مسیر WebSocket</Label>
            <Input
              id="cfg-path"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="/ws"
              disabled={isBusy}
              className="bg-input/50 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cfg-port" className="text-xs">پورت</Label>
            <Input
              id="cfg-port"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              placeholder="443"
              disabled={isBusy}
              className="bg-input/50 font-mono"
              inputMode="numeric"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button
            type="submit"
            disabled={isBusy}
            className="bg-primary text-primary-foreground hover:bg-primary/90 glow-primary"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            <span>تولید کانفیگ</span>
          </Button>
          <p className="text-xs text-muted-foreground">
            با فشردن این دکمه یک کانفیگ تصادفی با UUID منحصربه‌فرد ساخته می‌شود
          </p>
        </div>
      </form>
    </Card>
  )
}
