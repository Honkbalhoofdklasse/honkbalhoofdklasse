'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/shared/supabase/client'

export default function SignOutButton() {
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/admin/login')
  }

  return (
    <button type="button" onClick={signOut} className="bh-out bh-glass">
      Uitloggen
    </button>
  )
}
