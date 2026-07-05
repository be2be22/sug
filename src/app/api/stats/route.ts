import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/stats - آمار کلی پنل
export async function GET() {
  try {
    const [total, active, disabled, sumBytesAgg] = await Promise.all([
      db.config.count(),
      db.config.count({ where: { enabled: true } }),
      db.config.count({ where: { enabled: false } }),
      db.config.aggregate({ _sum: { usedBytes: true } }),
    ])
    return NextResponse.json({
      ok: true,
      data: {
        total,
        active,
        disabled,
        totalBytes: (sumBytesAgg._sum.usedBytes ?? BigInt(0)).toString(),
        timestamp: new Date().toISOString(),
      },
    })
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? 'server error' },
      { status: 500 }
    )
  }
}
