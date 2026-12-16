import { fmtNum, type Point } from '@/features/admin/domain/gsc-analytics'
import { DAY_MONTH, formatGameDate } from '@/shared/dates/gameDate'

export default function TimeChart({ data }: { data: Point[] }) {
  if (data.length === 0) return null
  const most = Math.max(...data.map((d) => d.clicks), 1)
  const day = (date: string) => formatGameDate(date, DAY_MONTH, 'nl-NL')

  return (
    <section className="bh-panel bh-chart">
      <h2>
        Kliks per dag <small>hoogste dag: {fmtNum(most)}</small>
      </h2>
      <ol>
        {data.map((d) => (
          <li key={d.date} title={`${day(d.date)}: ${fmtNum(d.clicks)} kliks`}>
            <i style={{ height: `${(d.clicks / most) * 100}%` }} />
            <span className="sr-only">
              {day(d.date)}: {d.clicks} kliks
            </span>
          </li>
        ))}
      </ol>
      <p>
        <small>{day(data[0].date)}</small>
        <small>{day(data[data.length - 1].date)}</small>
      </p>
    </section>
  )
}
