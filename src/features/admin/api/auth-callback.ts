import { NextResponse } from 'next/server'
import { createClient } from '@/shared/supabase/server'

function redirectOnSameHost(path: string) {
  return new NextResponse(null, { status: 307, headers: { Location: path } })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')

  if (code && !searchParams.get('error')) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return redirectOnSameHost('/admin')
  }

  return redirectOnSameHost('/admin/login?error=auth')
}
