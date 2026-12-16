import type { Metadata } from 'next'
import { Barlow_Condensed } from 'next/font/google'
import '@/features/admin/styles/base.css'
import '@/features/admin/styles/photos.css'
import '@/features/admin/styles/shell.css'
import '@/features/admin/styles/screens.css'

const board = Barlow_Condensed({
  subsets: ['latin'],
  weight: '900',
  style: 'italic',
  variable: '--font-board',
})

export const metadata: Metadata = {
  title: 'Beheer',
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={board.variable}>{children}</div>
}
