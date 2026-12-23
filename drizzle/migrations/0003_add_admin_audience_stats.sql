create or replace function public.admin_audience_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin((select auth.uid())) then
    raise exception 'Acesso restrito a administradores';
  end if;

  return (
    select jsonb_build_object(
      'total_views', (select count(*) from public.page_views),
      'unique_visitors', (select count(distinct session_key) from public.page_views where session_key is not null and session_key <> ''),
      'average_seconds', (select coalesce(round(avg(duration_seconds))::integer, 0) from public.page_views),
      'views_today', (select count(*) from public.page_views where created_at >= current_date),
      'by_day', (
        select coalesce(jsonb_agg(jsonb_build_object('day', day, 'views', views) order by day), '[]'::jsonb)
        from (
          select d::date as day, count(pv.id) as views
          from generate_series(current_date - interval '29 days', current_date, interval '1 day') as d
          left join public.page_views pv on pv.created_at::date = d::date
          group by d::date
        ) daily
      ),
      'top_articles', (
        select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'slug', slug, 'views', views) order by views desc, title), '[]'::jsonb)
        from (
          select a.id, a.title, a.slug, count(pv.id) as views
          from public.page_views pv
          inner join public.articles a on a.id = pv.article_id
          group by a.id, a.title, a.slug
          order by views desc, a.title
          limit 10
        ) ranked
      ),
      'least_articles', (
        select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'slug', slug, 'views', views) order by views asc, title), '[]'::jsonb)
        from (
          select a.id, a.title, a.slug, count(pv.id) as views
          from public.articles a
          left join public.page_views pv on pv.article_id = a.id
          where a.status = 'published'
          group by a.id, a.title, a.slug
          order by views asc, a.title
          limit 10
        ) ranked
      ),
      'by_category', (
        select coalesce(jsonb_agg(jsonb_build_object('name', name, 'kind', kind, 'views', views) order by views desc, name), '[]'::jsonb)
        from (
          select c.name, c.kind, count(pv.id) as views
          from public.page_views pv
          inner join public.articles a on a.id = pv.article_id
          inner join public.categories c on c.id = a.category_id
          group by c.id, c.name, c.kind
          order by views desc, c.name
          limit 15
        ) grouped
      ),
      'by_device', (
        select coalesce(jsonb_agg(jsonb_build_object('name', name, 'views', views) order by views desc, name), '[]'::jsonb)
        from (
          select coalesce(nullif(device, ''), 'Não informado') as name, count(*) as views
          from public.page_views
          group by coalesce(nullif(device, ''), 'Não informado')
          order by views desc, name
          limit 10
        ) grouped
      ),
      'by_referrer', (
        select coalesce(jsonb_agg(jsonb_build_object('name', name, 'views', views) order by views desc, name), '[]'::jsonb)
        from (
          select coalesce(nullif(referrer, ''), 'Acesso direto') as name, count(*) as views
          from public.page_views
          group by coalesce(nullif(referrer, ''), 'Acesso direto')
          order by views desc, name
          limit 10
        ) grouped
      )
    )
  );
end;
$$;

revoke execute on function public.admin_audience_stats() from public, anon;
grant execute on function public.admin_audience_stats() to authenticated, service_role;