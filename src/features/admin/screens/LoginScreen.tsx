'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import zonsondergang from '@/features/admin/assets/zonsondergang.webp'
import AdminLogo from '@/features/admin/components/AdminLogo'
import AdminStage from '@/features/admin/components/AdminStage'
import GoogleMark from '@/features/admin/components/GoogleMark'
import { createClient } from '@/shared/supabase/client'

function LoginPanel() {
  const loginFailed = useSearchParams().get('error') !== null
  const [loading, setLoading] = useState(false)
  const [startFailed, setStartFailed] = useState(false)

  async function signInWithGoogle() {
    setLoading(true)
    setStartFailed(false)
    const { error } = await createClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/admin/auth/callback` },
    })
    if (error) {
      setStartFailed(true)
      setLoading(false)
    }
  }

  return (
    <div className="bh-door-panel">
      <div className="bh-logo">
        <AdminLogo />
      </div>
      <h1>Beheer</h1>
      <p>Log in met het Google-account dat toegang heeft.</p>
      {(loginFailed || startFailed) && (
        <p role="alert" className="bh-message bad">
          Inloggen lukte niet. Probeer het nog een keer.
        </p>
      )}
      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={loading}
        className="bh-button white"
      >
        <GoogleMark />
        {loading ? 'Even wachten' : 'Inloggen met Google'}
      </button>
      <small>Nog geen toegang? Vraag Gijs of Louie om je toe te voegen.</small>
    </div>
  )
}

export default function LoginScreen() {
  return (
    <div className="bh">
      <main className="bh-door">
        <AdminStage photo={zonsondergang} focus="50% 42%" />
        <Suspense>
          <LoginPanel />
        </Suspense>
      </main>
    </div>
  )
}
