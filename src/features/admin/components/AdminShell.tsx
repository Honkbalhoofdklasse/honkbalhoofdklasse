import type { StaticImageData } from 'next/image'
import Link from 'next/link'
import AdminLogo from '@/features/admin/components/AdminLogo'
import AdminNav from '@/features/admin/components/AdminNav'
import AdminStage from '@/features/admin/components/AdminStage'
import SignOutButton from '@/features/admin/components/SignOutButton'

type Props = {
  title: string
  intro: string
  photo: StaticImageData
  focus: string
  links: { href: string; label: string }[]
  children: React.ReactNode
}

export default function AdminShell({ title, intro, photo, focus, links, children }: Props) {
  return (
    <div className="bh">
      <AdminStage photo={photo} focus={focus} />
      <header className="bh-bar">
        <Link href="/admin" aria-label="Overzicht van het beheer" className="bh-logo">
          <AdminLogo />
        </Link>
        {links.length > 1 && <AdminNav links={links} />}
        <SignOutButton />
      </header>
      <main className="bh-main">
        <div className="bh-head">
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        {children}
      </main>
    </div>
  )
}
