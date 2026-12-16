'use client'

import { useCallback, useEffect, useState } from 'react'
import BarList from '@/features/admin/components/BarList'
import TimeChart from '@/features/admin/components/TimeChart'
import {
  COUNTRY_NAMES,
  DEVICE_NAMES,
  fmtDecimal,
  fmtNum,
  type GscData,
} from '@/features/admin/domain/gsc-analytics'

const RANGES = [
  { label: '7 dagen', value: '7d' },
  { label: '28 dagen', value: '28d' },
  { label: '90 dagen', value: '90d' },
]

const pathOf = (url: string) => url.replace(/^https?:\/\/[^/]+/, '') || '/'

export default function AnalyticsScreen() {
  const [range, setRange] = useState('28d')
  const [data, setData] = useState<GscData | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')

  const load = useCallback(async (chosen: string) => {
    setState('loading')
    const res = await fetch(`/api/gsc?range=${chosen}`).catch(() => null)
    const json: GscData | null = res?.ok ? await res.json() : null
    const usable = json !== null && !json.error
    setData(usable ? json : null)
    setState(usable ? 'ready' : 'failed')
  }, [])

  useEffect(() => {
    localStorage.removeItem('admin-pw')
  }, [])

  useEffect(() => {
    load(range)
  }, [range, load])

  return (
    <>
      <div className="bh-chips">
        {RANGES.map(({ label, value }) => (
          <button
            key={value}
            type="button"
            aria-pressed={range === value}
            onClick={() => setRange(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {state === 'loading' && <p className="bh-note">Cijfers laden</p>}
      {state === 'failed' && (
        <p role="alert" className="bh-message bad">
          De cijfers van Google laden nu niet. Probeer het zo nog een keer.
        </p>
      )}
      {state === 'ready' && data && (
        <>
          <dl className="bh-panel bh-totals">
            <div>
              <dt>Kliks naar de site</dt>
              <dd>{fmtNum(data.totals.clicks)}</dd>
            </div>
            <div>
              <dt>Gezien in Google</dt>
              <dd>{fmtNum(data.totals.impressions)}</dd>
            </div>
            <div>
              <dt>Klikt door</dt>
              <dd>{fmtDecimal(data.totals.ctr * 100)}%</dd>
            </div>
            <div>
              <dt>Gemiddelde plek</dt>
              <dd>{fmtDecimal(data.totals.position)}</dd>
            </div>
          </dl>
          <TimeChart data={data.timeseries} />
          <div className="bh-columns">
            <BarList
              title="Zoekwoorden"
              rows={data.queries.map((q) => ({ label: q.query, ...q }))}
            />
            <BarList
              title="Pagina's"
              rows={data.pages.map((p) => ({ label: pathOf(p.page), ...p }))}
            />
            <BarList
              title="Landen"
              rows={data.countries.map((c) => ({
                label: COUNTRY_NAMES[c.country] ?? c.country.toUpperCase(),
                ...c,
              }))}
            />
            <BarList
              title="Apparaten"
              rows={data.devices.map((d) => ({ label: DEVICE_NAMES[d.device] ?? d.device, ...d }))}
            />
          </div>
        </>
      )}
    </>
  )
}
