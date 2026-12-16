import { fmtNum } from '@/features/admin/domain/gsc-analytics'

type Props = {
  title: string
  rows: { label: string; clicks: number; impressions: number }[]
}

export default function BarList({ title, rows }: Props) {
  const most = Math.max(...rows.map((r) => r.clicks), 1)

  return (
    <section className="bh-panel bh-bars">
      <h2>
        {title} <small>kliks</small>
      </h2>
      {rows.length === 0 && <p className="bh-note">Nog geen cijfers.</p>}
      <ol>
        {rows.slice(0, 10).map((r) => (
          <li key={r.label} title={`${fmtNum(r.impressions)} keer gezien in Google`}>
            <span>{r.label}</span>
            <span className="bh-number">{fmtNum(r.clicks)}</span>
            <i style={{ width: `${(r.clicks / most) * 100}%` }} />
          </li>
        ))}
      </ol>
    </section>
  )
}
