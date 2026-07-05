import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// DELETE /api/configs/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!id) {
      return NextResponse.json({ ok: false, error: 'id required' }, { status: 400 })
    }
    await db.config.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? 'server error' },
      { status: 500 }
    )
  }
}

// PATCH /api/configs/[id] - فعال/غیرفعال یا ویرایش
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!id) {
      return NextResponse.json({ ok: false, error: 'id required' }, { status: 400 })
    }
    const body = await req.json().catch(() => ({}))
    const data: any = {}
    if (typeof body.enabled === 'boolean') data.enabled = body.enabled
    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
    if (body.path && typeof body.path === 'string') data.path = body.path
    if (body.port && Number.isInteger(Number(body.port))) data.port = Number(body.port)

    const updated = await db.config.update({ where: { id }, data })
    return NextResponse.json({ ok: true, data: updated })
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? 'server error' },
      { status: 500 }
    )
  }
}
