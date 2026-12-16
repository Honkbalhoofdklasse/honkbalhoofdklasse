'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

export default function AdminNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname()
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    const current = nav.current?.querySelector<HTMLElement>(`[href='${pathname}']`)
    if (nav.current && current) nav.current.scrollLeft = current.offsetLeft - 60
  }, [pathname])

  return (
    <nav ref={nav} aria-label="Beheer" className="bh-nav bh-glass">
      {links.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  )
}
