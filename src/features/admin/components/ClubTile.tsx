import Image from 'next/image'
import { TEAM_COLORS, TEAM_LOGOS } from '@/shared/teams/teams'

export default function ClubTile({ teamId, size = 44 }: { teamId: string; size?: number }) {
  return (
    <span
      className="bh-club-tile"
      style={{ width: size, height: size, background: TEAM_COLORS[teamId] }}
    >
      {TEAM_LOGOS[teamId] && (
        <Image src={TEAM_LOGOS[teamId]} alt="" width={size} height={size} sizes={`${size}px`} />
      )}
    </span>
  )
}
