'use client'

import { useState } from 'react'
import ClubTile from '@/features/admin/components/ClubTile'
import { fmtGame, type Game, type Stream, TEAM_NAME } from '@/features/admin/domain/streams'

type Props = {
  game: Game
  stream: Stream | undefined
  onSave: (game: Game, url: string) => Promise<void>
  onRemove: (streamId: number) => Promise<void>
}

const clubName = (teamId: string) => TEAM_NAME[teamId] ?? teamId

export default function StreamCard({ game, stream, onSave, onRemove }: Props) {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const match = `${clubName(game.away_team_id)} tegen ${clubName(game.home_team_id)}`

  async function run(action: () => Promise<void>) {
    setBusy(true)
    await action()
    setBusy(false)
  }

  return (
    <li className="bh-panel bh-game">
      <div className="bh-match">
        <ClubTile teamId={game.away_team_id} />
        <ClubTile teamId={game.home_team_id} />
        <div>
          <b>
            {clubName(game.away_team_id)} @ {clubName(game.home_team_id)}
          </b>
          <small>{fmtGame(game)}</small>
        </div>
        {(game.status === 'live' || stream?.is_live) && <span className="bh-live">Live</span>}
      </div>

      {stream ? (
        <div className="bh-stream-link">
          <a href={stream.stream_url} target="_blank" rel="noopener noreferrer">
            {stream.stream_url.replace(/^https:\/\/(www\.)?/, '')}
          </a>
          <button
            type="button"
            className="bh-link danger"
            disabled={busy}
            aria-label={`Stream van ${match} weghalen`}
            onClick={() => run(() => onRemove(stream.id))}
          >
            Weghalen
          </button>
        </div>
      ) : (
        <form
          className="bh-inline-form"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => onSave(game, url.trim()))
          }}
        >
          <input
            type="url"
            required
            aria-label={`Link naar de stream van ${match}`}
            placeholder="https://youtube.com/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="bh-input"
          />
          <button type="submit" className="bh-button small" disabled={busy || !url.trim()}>
            {busy ? 'Bezig' : 'Opslaan'}
          </button>
        </form>
      )}
    </li>
  )
}
