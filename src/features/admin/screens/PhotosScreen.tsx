'use client'

import { useEffect, useRef, useState } from 'react'
import ClubPicker from '@/features/admin/components/ClubPicker'
import PlayerRow from '@/features/admin/components/PlayerRow'
import { findPlayers, photoOf } from '@/features/admin/domain/photos'
import { usePlayerPhotos } from '@/features/admin/hooks/usePlayerPhotos'

export default function PhotosScreen() {
  const { photos, players, uploading, message, shrinking, loadPhotos, upload, remove, shrinkAll } =
    usePlayerPhotos()
  const [teamId, setTeamId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const results = useRef<HTMLInputElement>(null)
  const shown = findPlayers(players, teamId, search)

  useEffect(() => {
    const onPhone = window.matchMedia('(max-width: 820px)').matches
    if (teamId && onPhone) results.current?.scrollIntoView()
  }, [teamId])

  return (
    <>
      <ClubPicker
        players={players}
        photos={photos}
        chosen={search ? null : teamId}
        onChoose={(id) => {
          setTeamId(id)
          setSearch('')
        }}
      />
      <input
        ref={results}
        type="search"
        aria-label="Zoek een speler"
        placeholder="Zoek een speler"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="bh-input bh-results"
      />
      {message && (
        <p role="status" className={`bh-message ${message.bad ? 'bad' : ''}`}>
          {message.text}
        </p>
      )}
      {shown.length > 0 ? (
        <ul className="bh-panel bh-list">
          {shown.map((player) => (
            <PlayerRow
              key={`${player.teamId}-${player.name}`}
              player={player}
              photo={photoOf(photos, player.name)}
              uploading={uploading}
              onUpload={(type, file) => upload(player, type, file)}
              onRemove={(type) => remove(player.name, type)}
              onMoved={loadPhotos}
            />
          ))}
        </ul>
      ) : (
        <p className="bh-note">
          {search ? 'Geen speler gevonden.' : 'Kies een club of zoek een speler.'}
        </p>
      )}
      <div className="bh-actions">
        <button
          type="button"
          className="bh-button quiet"
          onClick={shrinkAll}
          disabled={shrinking !== null || photos.length === 0}
        >
          {shrinking
            ? `Verkleinen: ${shrinking.done} van ${shrinking.total}`
            : "Alle foto's verkleinen"}
        </button>
        <small>Maakt te grote foto&apos;s kleiner, zodat de site snel blijft.</small>
      </div>
    </>
  )
}
