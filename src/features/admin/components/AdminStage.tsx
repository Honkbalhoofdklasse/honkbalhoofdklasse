import Image, { type StaticImageData } from 'next/image'
import type { CSSProperties } from 'react'

type Props = { photo: StaticImageData; focus: string }

export default function AdminStage({ photo, focus }: Props) {
  return (
    <div className="bh-stage" style={{ '--focus': focus } as CSSProperties}>
      <Image src={photo} alt="" fill sizes="100vw" priority />
    </div>
  )
}
