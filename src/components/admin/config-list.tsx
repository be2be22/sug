'use client'

import { useMemo, useState } from 'react'
import { Search, ServerOff } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ConfigCard } from './config-card'
import type { ConfigDTO } from '@/hooks/use-config-socket'

interface ConfigListProps {
  configs: ConfigDTO[]
  onDelete: (id: string) => Promise<void>
  onToggle: (id: string, enabled: boolean) => Promise<void>
}

export function ConfigList({ configs, onDelete, onToggle }: ConfigListProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return configs
    return configs.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.uuid.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q) ||
        c.path.toLowerCase().includes(q)
    )
  }, [configs, query])

  if (configs.length === 0) {
    return (
      <div className="glass rounded-lg p-10 text-center">
        <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-muted/40 flex items-center justify-center">
          <ServerOff className="h-7 w-7 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-1">هنوز کانفیگی وجود ندارد</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          برای ساخت اولین کانفیگ V2Ray WebSocket از فرم بالا استفاده کنید.
          کانفیگ‌ها به‌صورت لحظه‌ای از طریق WebSocket در همین پنل نمایش داده می‌شوند.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-muted-foreground">
          لیست کانفیگ‌ها ({filtered.length} از {configs.length})
        </h3>
        <div className="relative w-64 max-w-full">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو..."
            className="bg-input/50 pr-9 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {filtered.map((c) => (
          <ConfigCard key={c.id} config={c} onDelete={onDelete} onToggle={onToggle} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-8 text-sm text-muted-foreground">
          موردی با این فیلتر یافت نشد
        </div>
      )}
    </div>
  )
}
