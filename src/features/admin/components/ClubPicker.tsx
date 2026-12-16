import Image from 'next/image'
import {
  hasPhoto,
  photoOf,
  type PlayerPhoto,
  type RosterPlayer,
} from '@/features/admin/domain/photos'
import { TEAM_COLORS, TEAM_IDS, TEAM_LOGOS, TEAM_NAMES } from '@/shared/teams/teams'

type Props = {
  players: RosterPlayer[]
  photos: PlayerPhoto[]
  chosen: string | null
  onChoose: (teamId: string) => void
}

export default function ClubPicker({ players, photos, chosen, onChoose }: Props) {
  return (
    <div className="bh-clubs">
      {TEAM_IDS.map((teamId) => {
        const roster = players.filter((p) => p.teamId === teamId)
        const done = roster.filter((p) => hasPhoto(photoOf(photos, p.name))).length
        return (
          <button
            key={teamId}
            type="button"
            aria-pressed={chosen === teamId}
            onClick={() => onChoose(teamId)}
            style={{ background: TEAM_COLORS[teamId] }}
          >
            <Image src={TEAM_LOGOS[teamId]} alt="" width={72} height={72} sizes="72px" />
            <span>
              <b>{TEAM_NAMES[teamId]}</b>
              {done} van {roster.length} met foto
            </span>
          </button>
        )
      })}
    </div>
  )
}
