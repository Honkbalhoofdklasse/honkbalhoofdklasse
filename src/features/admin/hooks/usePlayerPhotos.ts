import { useCallback, useEffect, useState } from 'react'
import {
  type PhotoType,
  type PlayerPhoto,
  type RosterPlayer,
  STATIC_PLAYERS,
} from '@/features/admin/domain/photos'

const json = { 'content-type': 'application/json' }

export function usePlayerPhotos() {
  const [photos, setPhotos] = useState<PlayerPhoto[]>([])
  const [players, setPlayers] = useState(STATIC_PLAYERS)
  const [uploading, setUploading] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null)
  const [shrinking, setShrinking] = useState<{ done: number; total: number } | null>(null)

  const loadPhotos = useCallback(async () => {
    const res = await fetch('/api/admin/photos')
    if (res.ok) setPhotos(await res.json())
    else setMessage({ text: "De foto's laden niet. Log opnieuw in.", bad: true })
  }, [])

  useEffect(() => {
    localStorage.removeItem('admin-pw')
    loadPhotos()
    fetch('/api/all-players')
      .then((r) => r.json())
      .then((data: RosterPlayer[]) =>
        setPlayers(
          data
            .map(({ name, teamId }) => ({ name, teamId }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        ),
      )
      .catch(() => {})
  }, [loadPhotos])

  async function upload({ name, teamId }: RosterPlayer, photoType: PhotoType, file: File) {
    setUploading(`${name}-${photoType}`)
    const form = new FormData()
    form.append('file', file)
    form.append('playerName', name)
    form.append('teamId', teamId)
    form.append('photoType', photoType)
    const res = await fetch('/api/admin/upload-photo', { method: 'POST', body: form })
    const tooLarge = res.status === 413
    setMessage(
      res.ok
        ? { text: `Foto van ${name} staat erop.`, bad: false }
        : { text: tooLarge ? 'Die foto is groter dan 10 MB.' : 'Uploaden lukte niet.', bad: true },
    )
    if (res.ok) await loadPhotos()
    setUploading(null)
  }

  async function remove(name: string, photoType: PhotoType) {
    const kind = photoType === 'banner' ? 'de banner' : 'het portret'
    if (!confirm(`Wil je ${kind} van ${name} weghalen?`)) return
    const res = await fetch('/api/admin/photos', {
      method: 'DELETE',
      headers: json,
      body: JSON.stringify({ playerName: name, photoType }),
    })
    if (!res.ok) setMessage({ text: 'Weghalen lukte niet.', bad: true })
    await loadPhotos()
  }

  async function shrinkAll() {
    const targets = photos.flatMap((p) => [
      ...(p.banner_url ? [{ playerName: p.player_name, photoType: 'banner' }] : []),
      ...(p.headshot_url ? [{ playerName: p.player_name, photoType: 'headshot' }] : []),
    ])
    for (const [done, target] of targets.entries()) {
      setShrinking({ done, total: targets.length })
      await fetch('/api/admin/compress-photo', {
        method: 'POST',
        headers: json,
        body: JSON.stringify(target),
      })
    }
    setShrinking(null)
    await loadPhotos()
  }

  return {
    photos,
    players,
    uploading,
    message,
    shrinking,
    loadPhotos,
    upload,
    remove,
    shrinkAll,
  }
}
