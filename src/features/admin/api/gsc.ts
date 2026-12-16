import { type NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/features/admin/api/require-admin'
import { fetchGscData } from '@/features/admin/api/search-console'

const EMPTY = {
  totals: { clicks: 0, impressions: 0, ctr: 0, position: 0 },
  timeseries: [],
  queries: [],
  pages: [],
  countries: [],
  devices: [],
}

export async function GET(req: NextRequest) {
  const { denied } = await requireAdmin('can_analytics')
  if (denied) return denied

  try {
    const { searchParams } = new URL(req.url)
    const range = searchParams.get('range') ?? '28d'
    const days = range === '7d' ? 7 : range === '90d' ? 90 : range === '28d' ? 28 : 30

    const data = await fetchGscData(days)
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error('[gsc]', err)
    return NextResponse.json(
      { ...EMPTY, error: 'Internal error' },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
