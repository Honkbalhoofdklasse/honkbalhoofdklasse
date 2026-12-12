import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isNicknameAllowed } from '../domain/nicknameFilter'

const bodySchema = z.object({ nickname: z.string().min(1).max(30) })

// Lets the site and the app check a nickname before someone starts picking
export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ allowed: false })
  return NextResponse.json({ allowed: isNicknameAllowed(parsed.data.nickname) })
}
