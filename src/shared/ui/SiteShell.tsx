'use client'

import { usePathname } from 'next/navigation'

type Props = { header: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }

export default function SiteShell({ header, footer, children }: Props) {
  const isAdmin = /^\/admin(\/|$)/.test(usePathname())
  if (isAdmin) return <>{children}</>

  return (
    <>
      {header}
      <main className="pt-20">{children}</main>
      {footer}
    </>
  )
}
