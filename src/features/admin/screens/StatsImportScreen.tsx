'use client'

import { useEffect, useState } from 'react'
import { DAY_MONTH, formatGameDate } from '@/shared/dates/gameDate'

type Series = {
  seriesDate: string
  gameDates: string[]
  gameCount: number
  imported: boolean
  importing: boolean
  result: string | null
}

const day = (date: string) => formatGameDate(date, DAY_MONTH, 'nl-NL')

export default function StatsImportScreen() {
  const [series, setSeries] = useState<Series[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch('/api/admin/import-series')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setSeries(data.series))
      .catch(() => setFailed(true))
  }, [])

  function change(seriesDate: string, fields: Partial<Series>) {
    setSeries(
      (all) => all?.map((s) => (s.seriesDate === seriesDate ? { ...s, ...fields } : s)) ?? null,
    )
  }

  async function importSeries({ seriesDate, imported }: Series) {
    change(seriesDate, { importing: true, result: null })
    const res = await fetch('/api/admin/import-series', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seriesDate }),
    })
    const json = await res.json().catch(() => ({}))
    change(seriesDate, {
      importing: false,
      imported: imported || res.ok,
      result: res.ok
        ? `${json.gamesProcessed} wedstrijden, ${json.battersImported} hitters en ${json.pitchersImported} pitchers opgehaald`
        : 'Ophalen lukte niet. Probeer het nog een keer.',
    })
  }

  if (failed) {
    return (
      <p role="alert" className="bh-message bad">
        De series laden niet. Log opnieuw in of probeer het zo nog een keer.
      </p>
    )
  }
  if (series === null) return <p className="bh-note">Series laden</p>
  if (series.length === 0) return <p className="bh-message">Er zijn nog geen gespeelde series.</p>

  return (
    <ul className="bh-panel bh-list">
      {series.map((s) => (
        <li key={s.seriesDate} className="bh-series">
          <div>
            <b>
              {day(s.seriesDate)}
              {s.gameDates.length > 1 && ` t/m ${day(s.gameDates[s.gameDates.length - 1])}`}
            </b>
            <small>
              {s.gameCount} {s.gameCount === 1 ? 'wedstrijd' : 'wedstrijden'}
              {s.imported ? ', stats staan erin' : ', nog niet opgehaald'}
            </small>
            {s.result && <small role="status">{s.result}</small>}
          </div>
          <button
            type="button"
            className={`bh-button small ${s.imported ? 'quiet' : ''}`}
            onClick={() => importSeries(s)}
            disabled={s.importing}
          >
            {s.importing ? 'Bezig' : s.imported ? 'Opnieuw ophalen' : 'Ophalen'}
          </button>
        </li>
      ))}
    </ul>
  )
}
