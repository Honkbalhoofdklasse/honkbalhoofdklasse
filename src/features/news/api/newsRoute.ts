import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { supabase } from '@/shared/supabase/legacy'

const SUMMARY = 'title, slug, excerpt, cover_image_url, author, published_at, title_en, excerpt_en'
const FULL = `${SUMMARY}, content, content_en`
const LATEST = 40
const CACHE = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' }

const listQuery = z.object({ include: z.literal('content').optional() })
const articleParams = z.object({ slug: z.string().min(1).max(200) })

const invalid = () => NextResponse.json({ error: 'Invalid request' }, { status: 400 })

function unavailable(error: unknown) {
  console.error('news articles unavailable', error)
  return NextResponse.json({ error: 'News is unavailable' }, { status: 503 })
}

export async function GET(req: NextRequest) {
  const query = listQuery.safeParse(Object.fromEntries(req.nextUrl.searchParams))
  if (!query.success) return invalid()

  const articles = supabase
    .from('news_articles')
    .select(query.data.include ? FULL : SUMMARY)
    .order('published_at', { ascending: false })
  const { data, error } = await (query.data.include ? articles : articles.limit(LATEST))
  return error ? unavailable(error) : NextResponse.json(data, { headers: CACHE })
}

export async function getArticleBySlug(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const parsed = articleParams.safeParse(await params)
  if (!parsed.success) return invalid()

  const { data, error } = await supabase
    .from('news_articles')
    .select(FULL)
    .eq('slug', parsed.data.slug)
    .limit(1)
  return error ? unavailable(error) : NextResponse.json(data, { headers: CACHE })
}
