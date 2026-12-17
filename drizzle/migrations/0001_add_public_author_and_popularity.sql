alter table public.articles add column author_name text not null default 'Redação Jornal Popular';

create or replace function public.popular_article_stats(limit_count integer default 5)
returns table (article_id uuid, views bigint)
language sql stable security definer set search_path = public as $$
  select pv.article_id, count(*)::bigint as views
  from public.page_views pv
  inner join public.articles a on a.id = pv.article_id
  where pv.article_id is not null and a.status = 'published' and a.published_at <= now()
  group by pv.article_id
  order by views desc, pv.article_id
  limit least(greatest(coalesce(limit_count, 5), 1), 20);
$$;
revoke execute on function public.popular_article_stats(integer) from public;
grant execute on function public.popular_article_stats(integer) to anon, authenticated, service_role;
