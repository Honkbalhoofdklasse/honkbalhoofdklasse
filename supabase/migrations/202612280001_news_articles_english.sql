-- The site reads articles with the public key. Without this policy it gets an empty list.
drop policy if exists "Public read" on public.news_articles;
create policy "Public read" on public.news_articles for select using (true);

-- Optional English version. An article with title_en gets its own page under /en/news.
alter table public.news_articles
  add column if not exists title_en text,
  add column if not exists excerpt_en text,
  add column if not exists content_en text;
