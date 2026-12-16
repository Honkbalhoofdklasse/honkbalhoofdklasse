'use client'

import { useCallback, useEffect, useState } from 'react'
import StreamCard from '@/features/admin/components/StreamCard'
import { detectPlatform, type Game, type Stream, TEAM_NAME } from '@/features/admin/domain/streams'

type Message = { text: string; bad: boolean }

const send = (method: 'POST' | 'DELETE', body: unknown) =>
  fetch('/api/admin/streams', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

export default function StreamsScreen() {
  const [games, setGames] = useState<Game[] | null>(null)
  const [streams, setStreams] = useState<Stream[]>([])
  const [message, setMessage] = useState<Message | null>(null)

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/streams')
    const data = res.ok ? await res.json() : { games: [], streams: [] }
    setGames(data.games)
    setStreams(data.streams)
    if (!res.ok) setMessage({ text: 'De wedstrijden laden niet. Log opnieuw in.', bad: true })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function save(game: Game, url: string) {
    const clubName = (teamId: string) => TEAM_NAME[teamId] ?? teamId
    const res = await send('POST', {
      title: `${clubName(game.away_team_id)} vs ${clubName(game.home_team_id)}`,
      stream_url: url,
      platform: detectPlatform(url),
      game_id: game.id,
      scheduled_at: `${game.game_date}T${game.game_time ?? '12:00:00'}`,
    })
    const reason =
      res.status === 400 ? 'Gebruik een volledige link met https://' : 'Log opnieuw in.'
    setMessage(
      res.ok
        ? { text: 'De stream staat erbij.', bad: false }
        : { text: `Niet opgeslagen. ${reason}`, bad: true },
    )
    if (res.ok) await load()
  }

  async function remove(id: number) {
    const res = await send('DELETE', { id })
    setMessage(
      res.ok
        ? { text: 'De stream is weg.', bad: false }
        : { text: 'Weghalen lukte niet.', bad: true },
    )
    await load()
  }

  return (
    <>
      {message && (
        <p role="status" className={`bh-message ${message.bad ? 'bad' : ''}`}>
          {message.text}
        </p>
      )}
      {games === null && <p className="bh-note">Wedstrijden laden</p>}
      {games?.length === 0 && (
        <p className="bh-message">
          Er staan nu geen wedstrijden op het programma. Zodra het schema erin staat, zie je ze
          hier.
        </p>
      )}
      <ul className="bh-games">
        {games?.map((game) => (
          <StreamCard
            key={game.id}
            game={game}
            stream={streams.find((s) => s.game_id === game.id)}
            onSave={save}
            onRemove={remove}
          />
        ))}
      </ul>
    </>
  )
}
