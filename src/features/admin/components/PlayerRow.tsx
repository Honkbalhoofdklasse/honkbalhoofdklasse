'use client'

import { useState } from 'react'
import ClubTile from '@/features/admin/components/ClubTile'
import FocalPointEditor from '@/features/admin/components/FocalPointEditor'
import UploadButton from '@/features/admin/components/UploadButton'
import type { PhotoType, PlayerPhoto, RosterPlayer } from '@/features/admin/domain/photos'
import { TEAM_NAMES } from '@/shared/teams/teams'

type Props = {
  player: RosterPlayer
  photo: PlayerPhoto | null
  uploading: string | null
  onUpload: (type: PhotoType, file: File) => void
  onRemove: (type: PhotoType) => void
  onMoved: () => void
}

export default function PlayerRow({
  player: { name, teamId },
  photo,
  uploading,
  onUpload,
  onRemove,
  onMoved,
}: Props) {
  const [moving, setMoving] = useState(false)
  const focalX = photo?.banner_focal_x ?? 50
  const focalY = photo?.banner_focal_y ?? 50

  return (
    <li className="bh-player">
      {photo?.headshot_url ? (
        <img src={photo.headshot_url} alt="" className="bh-portrait" loading="lazy" />
      ) : (
        <ClubTile teamId={teamId} size={56} />
      )}
      <div className="bh-player-name">
        <b>{name}</b>
        <small>{TEAM_NAMES[teamId] ?? teamId}</small>
      </div>

      <div className="bh-photo-slot">
        <UploadButton
          label={photo?.headshot_url ? 'Nieuw portret' : 'Portret toevoegen'}
          uploading={uploading === `${name}-headshot`}
          onFile={(f) => onUpload('headshot', f)}
        />
        {photo?.headshot_url && (
          <button type="button" className="bh-link danger" onClick={() => onRemove('headshot')}>
            Weghalen
          </button>
        )}
      </div>

      <div className="bh-photo-slot">
        {photo?.banner_url && (
          <button
            type="button"
            className="bh-banner"
            aria-label={`Uitsnede van de banner van ${name} aanpassen`}
            onClick={() => setMoving(true)}
          >
            <img
              src={photo.banner_url}
              alt=""
              loading="lazy"
              style={{ objectPosition: `${focalX}% ${focalY}%` }}
            />
          </button>
        )}
        <UploadButton
          label={photo?.banner_url ? 'Nieuwe banner' : 'Banner toevoegen'}
          uploading={uploading === `${name}-banner`}
          onFile={(f) => onUpload('banner', f)}
        />
        {photo?.banner_url && (
          <button type="button" className="bh-link danger" onClick={() => onRemove('banner')}>
            Weghalen
          </button>
        )}
      </div>

      {moving && photo?.banner_url && (
        <FocalPointEditor
          playerName={name}
          url={photo.banner_url}
          initialX={focalX}
          initialY={focalY}
          onSaved={() => {
            onMoved()
            setMoving(false)
          }}
          onClose={() => setMoving(false)}
        />
      )}
    </li>
  )
}
