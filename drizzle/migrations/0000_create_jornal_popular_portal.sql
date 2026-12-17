create type public.app_role as enum ('principal_admin', 'admin', 'editor', 'journalist', 'contributor');
create type public.article_status as enum ('draft', 'review', 'scheduled', 'published', 'unpublished');
create type public.submission_status as enum ('new', 'in_review', 'approved', 'rejected', 'needs_info', 'archived');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  bio text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique(user_id, role)
);
create index user_roles_user_id_idx on public.user_roles(user_id);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table public.authorized_emails (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role public.app_role not null default 'contributor',
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index authorized_emails_invited_by_idx on public.authorized_emails(invited_by);
grant select, insert, update, delete on public.authorized_emails to authenticated;
grant all on public.authorized_emails to service_role;
alter table public.authorized_emails enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;
create or replace function public.is_admin(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('principal_admin', 'admin'));
$$;
create or replace function public.can_publish(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('principal_admin', 'admin', 'editor'));
$$;
create or replace function public.is_principal(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = 'principal_admin');
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_admin(uuid) from public, anon;
revoke execute on function public.can_publish(uuid) from public, anon;
revoke execute on function public.is_principal(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_admin(uuid) to authenticated, service_role;
grant execute on function public.can_publish(uuid) to authenticated, service_role;
grant execute on function public.is_principal(uuid) to authenticated, service_role;

create policy "profiles read own or admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_admin((select auth.uid())));
create policy "profiles update own or admin" on public.profiles for update to authenticated using (id = (select auth.uid()) or public.is_admin((select auth.uid()))) with check (id = (select auth.uid()) or public.is_admin((select auth.uid())));
create policy "roles read own or admin" on public.user_roles for select to authenticated using (user_id = (select auth.uid()) or public.is_admin((select auth.uid())));
create policy "principal inserts roles" on public.user_roles for insert to authenticated with check (public.is_principal((select auth.uid())));
create policy "principal updates roles" on public.user_roles for update to authenticated using (public.is_principal((select auth.uid()))) with check (public.is_principal((select auth.uid())));
create policy "principal deletes roles" on public.user_roles for delete to authenticated using (public.is_principal((select auth.uid())));
create policy "admins read authorized emails" on public.authorized_emails for select to authenticated using (public.is_admin((select auth.uid())));
create policy "principal inserts authorized emails" on public.authorized_emails for insert to authenticated with check (public.is_principal((select auth.uid())));
create policy "principal updates authorized emails" on public.authorized_emails for update to authenticated using (public.is_principal((select auth.uid()))) with check (public.is_principal((select auth.uid())));
create policy "principal deletes authorized emails" on public.authorized_emails for delete to authenticated using (public.is_principal((select auth.uid())));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare invited_role public.app_role;
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  select role into invited_role from public.authorized_emails where lower(email) = lower(new.email) limit 1;
  if invited_role is not null then
    insert into public.user_roles (user_id, role) values (new.id, invited_role) on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.authorized_emails (email, role) values ('kaiquemuzetti489@gmail.com', 'principal_admin');

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  kind text not null default 'editorial',
  position integer not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.categories to anon;
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public reads visible categories" on public.categories for select to anon using (visible = true);
create policy "staff reads categories" on public.categories for select to authenticated using (visible = true or public.is_admin((select auth.uid())));
create policy "admins insert categories" on public.categories for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update categories" on public.categories for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete categories" on public.categories for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger categories_set_updated_at before update on public.categories for each row execute function public.set_updated_at();
insert into public.categories (name, slug, kind, position) values
('Famosos', 'famosos', 'editorial', 1), ('Política', 'politica', 'editorial', 2), ('Esportes', 'esportes', 'editorial', 3),
('Entretenimento', 'entretenimento', 'editorial', 4), ('Cidades', 'cidades', 'editorial', 5), ('Região', 'regiao', 'editorial', 6),
('Brasil', 'brasil', 'editorial', 7), ('Notícias', 'noticias', 'editorial', 8), ('São Paulo', 'sao-paulo', 'editorial', 9),
('Fama', 'fama', 'editorial', 10), ('Capivari', 'capivari', 'city', 1), ('Rafard', 'rafard', 'city', 2),
('Mombuca', 'mombuca', 'city', 3), ('Elias Fausto', 'elias-fausto', 'city', 4), ('Monte Mor', 'monte-mor', 'city', 5),
('Outras Cidades', 'outras-cidades', 'city', 6);

create table public.navigation_items (
  id uuid primary key default gen_random_uuid(),
  menu text not null,
  label text not null,
  destination text not null,
  position integer not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index navigation_items_menu_position_idx on public.navigation_items(menu, position);
grant select on public.navigation_items to anon;
grant select, insert, update, delete on public.navigation_items to authenticated;
grant all on public.navigation_items to service_role;
alter table public.navigation_items enable row level security;
create policy "public reads visible navigation" on public.navigation_items for select to anon using (visible = true);
create policy "staff reads navigation" on public.navigation_items for select to authenticated using (visible = true or public.is_admin((select auth.uid())));
create policy "admins insert navigation" on public.navigation_items for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update navigation" on public.navigation_items for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete navigation" on public.navigation_items for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger navigation_items_set_updated_at before update on public.navigation_items for each row execute function public.set_updated_at();
insert into public.navigation_items (menu, label, destination, position) values
('main', 'FAMOSOS', '/editoria/famosos', 1), ('main', 'POLÍTICA', '/editoria/politica', 2), ('main', 'ESPORTES', '/editoria/esportes', 3),
('main', 'ENTRETENIMENTO', '/editoria/entretenimento', 4), ('main', 'CIDADES', '/editoria/cidades', 5), ('main', 'REGIÃO', '/editoria/regiao', 6),
('main', 'BRASIL', '/editoria/brasil', 7), ('main', 'NOTÍCIAS', '/editoria/noticias', 8), ('main', 'AO VIVO', '/ao-vivo', 9),
('cities', 'Capivari', '/cidade/capivari', 1), ('cities', 'Rafard', '/cidade/rafard', 2), ('cities', 'Mombuca', '/cidade/mombuca', 3),
('cities', 'Elias Fausto', '/cidade/elias-fausto', 4), ('cities', 'Monte Mor', '/cidade/monte-mor', 5), ('cities', 'Outras Cidades', '/cidade/outras-cidades', 6),
('cities', 'Política', '/editoria/politica', 7), ('cities', 'São Paulo', '/editoria/sao-paulo', 8), ('cities', 'Brasil', '/editoria/brasil', 9),
('cities', 'Fama', '/editoria/fama', 10);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  slug text not null unique,
  content text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  author_id uuid references public.profiles(id) on delete set null,
  editor_id uuid references public.profiles(id) on delete set null,
  publisher_id uuid references public.profiles(id) on delete set null,
  status public.article_status not null default 'draft',
  featured boolean not null default false,
  headline boolean not null default false,
  cover_url text,
  cover_alt text not null default '',
  video_url text,
  seo_title text not null default '',
  seo_description text not null default '',
  keywords text[] not null default '{}',
  correction_note text,
  published_at timestamptz,
  scheduled_for timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index articles_category_id_idx on public.articles(category_id);
create index articles_author_id_idx on public.articles(author_id);
create index articles_editor_id_idx on public.articles(editor_id);
create index articles_publisher_id_idx on public.articles(publisher_id);
create index articles_status_published_idx on public.articles(status, published_at desc);
create index articles_slug_idx on public.articles(slug);
grant select on public.articles to anon;
grant select, insert, update, delete on public.articles to authenticated;
grant all on public.articles to service_role;
alter table public.articles enable row level security;
create policy "public reads published articles" on public.articles for select to anon using (status = 'published' and published_at is not null and published_at <= now());
create policy "staff reads articles" on public.articles for select to authenticated using ((status = 'published' and published_at is not null and published_at <= now()) or public.can_publish((select auth.uid())) or author_id = (select auth.uid()));
create policy "staff inserts articles" on public.articles for insert to authenticated with check (public.can_publish((select auth.uid())) or (author_id = (select auth.uid()) and status in ('draft', 'review')));
create policy "staff updates articles" on public.articles for update to authenticated using (public.can_publish((select auth.uid())) or author_id = (select auth.uid())) with check (public.can_publish((select auth.uid())) or (author_id = (select auth.uid()) and status in ('draft', 'review')));
create policy "admins delete articles" on public.articles for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger articles_set_updated_at before update on public.articles for each row execute function public.set_updated_at();

create table public.article_images (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  url text not null,
  alt text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index article_images_article_id_idx on public.article_images(article_id);
grant select on public.article_images to anon;
grant select, insert, update, delete on public.article_images to authenticated;
grant all on public.article_images to service_role;
alter table public.article_images enable row level security;
create policy "public reads published article images" on public.article_images for select to anon using (exists (select 1 from public.articles a where a.id = article_id and a.status = 'published' and a.published_at <= now()));
create policy "staff reads article images" on public.article_images for select to authenticated using (public.can_publish((select auth.uid())) or exists (select 1 from public.articles a where a.id = article_id and (a.author_id = (select auth.uid()) or (a.status = 'published' and a.published_at <= now()))));
create policy "staff inserts article images" on public.article_images for insert to authenticated with check (public.can_publish((select auth.uid())) or exists (select 1 from public.articles a where a.id = article_id and a.author_id = (select auth.uid())));
create policy "staff updates article images" on public.article_images for update to authenticated using (public.can_publish((select auth.uid())) or exists (select 1 from public.articles a where a.id = article_id and a.author_id = (select auth.uid()))) with check (public.can_publish((select auth.uid())) or exists (select 1 from public.articles a where a.id = article_id and a.author_id = (select auth.uid())));
create policy "staff deletes article images" on public.article_images for delete to authenticated using (public.can_publish((select auth.uid())) or exists (select 1 from public.articles a where a.id = article_id and a.author_id = (select auth.uid())));

create table public.article_revisions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  snapshot jsonb not null,
  change_summary text not null default 'Alteração editorial',
  created_at timestamptz not null default now()
);
create index article_revisions_article_id_idx on public.article_revisions(article_id, created_at desc);
create index article_revisions_changed_by_idx on public.article_revisions(changed_by);
grant select on public.article_revisions to authenticated;
grant all on public.article_revisions to service_role;
alter table public.article_revisions enable row level security;
create policy "staff reads revisions" on public.article_revisions for select to authenticated using (public.can_publish((select auth.uid())) or exists (select 1 from public.articles a where a.id = article_id and a.author_id = (select auth.uid())));
create or replace function public.record_article_revision()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.title is distinct from new.title or old.subtitle is distinct from new.subtitle or old.content is distinct from new.content or old.cover_url is distinct from new.cover_url or old.category_id is distinct from new.category_id or old.status is distinct from new.status or old.correction_note is distinct from new.correction_note then
    insert into public.article_revisions (article_id, changed_by, snapshot, change_summary) values (old.id, auth.uid(), to_jsonb(old), case when old.status is distinct from new.status then 'Status alterado de ' || old.status || ' para ' || new.status else 'Conteúdo editorial atualizado' end);
  end if;
  return new;
end;
$$;
create trigger articles_record_revision after update on public.articles for each row execute function public.record_article_revision();

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default '',
  bio text not null default '',
  photo_url text,
  profile_url text,
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.teams to anon;
grant select, insert, update, delete on public.teams to authenticated;
grant all on public.teams to service_role;
alter table public.teams enable row level security;
create policy "public reads active team" on public.teams for select to anon using (active = true);
create policy "staff reads team" on public.teams for select to authenticated using (active = true or public.is_admin((select auth.uid())));
create policy "admins insert team" on public.teams for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update team" on public.teams for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete team" on public.teams for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger teams_set_updated_at before update on public.teams for each row execute function public.set_updated_at();
insert into public.teams (name, role, bio, photo_url, profile_url, position) values ('KAIQUE AUGUSTO', 'Fundador', 'Fundador oficial do Jornal Popular, responsável pela criação e idealização do veículo de comunicação.', '/__l5e/assets-v1/04060b2b-93f3-4778-8364-965dc44704ce/kaique-augusto.png', 'https://www.instagram.com/kaique_autismo/', 1);

create table public.journalists (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  photo_url text,
  job_title text not null default '',
  biography text not null default '',
  email text not null,
  beats text[] not null default '{}',
  active boolean not null default true,
  public_author boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journalists_profile_id_idx on public.journalists(profile_id);
grant select on public.journalists to anon;
grant select, insert, update, delete on public.journalists to authenticated;
grant all on public.journalists to service_role;
alter table public.journalists enable row level security;
create policy "public reads public journalists" on public.journalists for select to anon using (active = true and public_author = true);
create policy "staff reads journalists" on public.journalists for select to authenticated using ((active = true and public_author = true) or public.is_admin((select auth.uid())) or profile_id = (select auth.uid()));
create policy "admins insert journalists" on public.journalists for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update journalists" on public.journalists for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete journalists" on public.journalists for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger journalists_set_updated_at before update on public.journalists for each row execute function public.set_updated_at();

create table public.ads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  image_url text not null,
  target_url text not null,
  placement text not null default 'home_top',
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.ads to anon;
grant select, insert, update, delete on public.ads to authenticated;
grant all on public.ads to service_role;
alter table public.ads enable row level security;
create policy "public reads active ads" on public.ads for select to anon using (active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy "staff reads ads" on public.ads for select to authenticated using (public.is_admin((select auth.uid())) or (active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())));
create policy "admins insert ads" on public.ads for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update ads" on public.ads for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete ads" on public.ads for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger ads_set_updated_at before update on public.ads for each row execute function public.set_updated_at();

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  title text not null,
  category text not null,
  city text not null,
  location text not null default '',
  event_date date not null,
  description text not null,
  status public.submission_status not null default 'new',
  reviewer_id uuid references public.profiles(id) on delete set null,
  reviewer_notes text not null default '',
  converted_article_id uuid references public.articles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index submissions_reviewer_id_idx on public.submissions(reviewer_id);
create index submissions_converted_article_id_idx on public.submissions(converted_article_id);
create index submissions_status_created_idx on public.submissions(status, created_at desc);
grant select, update, delete on public.submissions to authenticated;
grant all on public.submissions to service_role;
alter table public.submissions enable row level security;
create policy "editors read submissions" on public.submissions for select to authenticated using (public.can_publish((select auth.uid())));
create policy "editors update submissions" on public.submissions for update to authenticated using (public.can_publish((select auth.uid()))) with check (public.can_publish((select auth.uid())));
create policy "admins delete submissions" on public.submissions for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger submissions_set_updated_at before update on public.submissions for each row execute function public.set_updated_at();

create table public.submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  storage_path text not null,
  original_name text not null,
  content_type text not null,
  size_bytes integer not null,
  created_at timestamptz not null default now()
);
create index submission_files_submission_id_idx on public.submission_files(submission_id);
grant select, delete on public.submission_files to authenticated;
grant all on public.submission_files to service_role;
alter table public.submission_files enable row level security;
create policy "editors read submission files" on public.submission_files for select to authenticated using (public.can_publish((select auth.uid())));
create policy "admins delete submission files" on public.submission_files for delete to authenticated using (public.is_admin((select auth.uid())));

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  status text not null default 'active',
  consent_given boolean not null default false,
  consent_text text not null,
  consented_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  unsubscribe_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index newsletter_subscribers_status_idx on public.newsletter_subscribers(status);
grant select, update, delete on public.newsletter_subscribers to authenticated;
grant all on public.newsletter_subscribers to service_role;
alter table public.newsletter_subscribers enable row level security;
create policy "admins read subscribers" on public.newsletter_subscribers for select to authenticated using (public.is_admin((select auth.uid())));
create policy "admins update subscribers" on public.newsletter_subscribers for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete subscribers" on public.newsletter_subscribers for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger newsletter_subscribers_set_updated_at before update on public.newsletter_subscribers for each row execute function public.set_updated_at();

create table public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  article_id uuid references public.articles(id) on delete set null,
  subject text not null,
  preheader text not null default '',
  custom_message text not null default '',
  status text not null default 'draft',
  created_by uuid references public.profiles(id) on delete set null,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index newsletter_campaigns_article_id_idx on public.newsletter_campaigns(article_id);
create index newsletter_campaigns_created_by_idx on public.newsletter_campaigns(created_by);
grant select, insert, update, delete on public.newsletter_campaigns to authenticated;
grant all on public.newsletter_campaigns to service_role;
alter table public.newsletter_campaigns enable row level security;
create policy "admins read campaigns" on public.newsletter_campaigns for select to authenticated using (public.is_admin((select auth.uid())));
create policy "admins insert campaigns" on public.newsletter_campaigns for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update campaigns" on public.newsletter_campaigns for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete campaigns" on public.newsletter_campaigns for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger newsletter_campaigns_set_updated_at before update on public.newsletter_campaigns for each row execute function public.set_updated_at();

create table public.newsletter_deliveries (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.newsletter_campaigns(id) on delete cascade,
  subscriber_id uuid not null references public.newsletter_subscribers(id) on delete cascade,
  status text not null default 'queued',
  provider_id text,
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique(campaign_id, subscriber_id)
);
create index newsletter_deliveries_campaign_id_idx on public.newsletter_deliveries(campaign_id);
create index newsletter_deliveries_subscriber_id_idx on public.newsletter_deliveries(subscriber_id);
grant select on public.newsletter_deliveries to authenticated;
grant all on public.newsletter_deliveries to service_role;
alter table public.newsletter_deliveries enable row level security;
create policy "admins read deliveries" on public.newsletter_deliveries for select to authenticated using (public.is_admin((select auth.uid())));

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index site_settings_updated_by_idx on public.site_settings(updated_by);
grant select on public.site_settings to anon;
grant select, insert, update, delete on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "public reads public settings" on public.site_settings for select to anon using (is_public = true);
create policy "staff reads settings" on public.site_settings for select to authenticated using (is_public = true or public.is_admin((select auth.uid())));
create policy "admins insert settings" on public.site_settings for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update settings" on public.site_settings for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete settings" on public.site_settings for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger site_settings_set_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
insert into public.site_settings (key, value, is_public) values
('social_links', '{"instagram":"","facebook":"","youtube":"","tiktok":"","whatsapp":""}', true),
('language_options', '["pt-BR","es-ES","fr-FR","en-US"]', true),
('comments_enabled', 'false', true),
('translation', '{"enabled":false,"provider":null}', false);

create table public.live_streams (
  id uuid primary key default gen_random_uuid(),
  active boolean not null default false,
  title text not null default '',
  video_url text not null default '',
  channel_url text not null default '',
  video_id text not null default '',
  redirect_url text not null default '',
  display_mode text not null default 'page',
  auto_detect boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index live_streams_updated_by_idx on public.live_streams(updated_by);
grant select on public.live_streams to anon;
grant select, insert, update, delete on public.live_streams to authenticated;
grant all on public.live_streams to service_role;
alter table public.live_streams enable row level security;
create policy "public reads active live" on public.live_streams for select to anon using (active = true);
create policy "staff reads live" on public.live_streams for select to authenticated using (active = true or public.is_admin((select auth.uid())));
create policy "admins insert live" on public.live_streams for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update live" on public.live_streams for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete live" on public.live_streams for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger live_streams_set_updated_at before update on public.live_streams for each row execute function public.set_updated_at();
insert into public.live_streams (active) values (false);

create table public.correction_requests (
  id uuid primary key default gen_random_uuid(),
  article_id uuid references public.articles(id) on delete cascade,
  name text,
  contact text,
  description text not null,
  complementary_info text not null default '',
  status text not null default 'new',
  reviewer_id uuid references public.profiles(id) on delete set null,
  response text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index correction_requests_article_id_idx on public.correction_requests(article_id);
create index correction_requests_reviewer_id_idx on public.correction_requests(reviewer_id);
grant select, update, delete on public.correction_requests to authenticated;
grant all on public.correction_requests to service_role;
alter table public.correction_requests enable row level security;
create policy "editors read corrections" on public.correction_requests for select to authenticated using (public.can_publish((select auth.uid())));
create policy "editors update corrections" on public.correction_requests for update to authenticated using (public.can_publish((select auth.uid()))) with check (public.can_publish((select auth.uid())));
create policy "admins delete corrections" on public.correction_requests for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger correction_requests_set_updated_at before update on public.correction_requests for each row execute function public.set_updated_at();

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  name text not null,
  email text,
  content text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comments_article_id_status_idx on public.comments(article_id, status);
grant select on public.comments to anon;
grant select, update, delete on public.comments to authenticated;
grant all on public.comments to service_role;
alter table public.comments enable row level security;
create policy "public reads approved comments" on public.comments for select to anon using (status = 'approved');
create policy "editors read comments" on public.comments for select to authenticated using (status = 'approved' or public.can_publish((select auth.uid())));
create policy "editors update comments" on public.comments for update to authenticated using (public.can_publish((select auth.uid()))) with check (public.can_publish((select auth.uid())));
create policy "admins delete comments" on public.comments for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger comments_set_updated_at before update on public.comments for each row execute function public.set_updated_at();

create table public.social_integrations (
  id uuid primary key default gen_random_uuid(),
  platform text not null unique,
  external_url text not null default '',
  enabled boolean not null default false,
  status text not null default 'disconnected',
  publication_mode text not null default 'manual',
  beats text[] not null default '{}',
  settings jsonb not null default '{}'::jsonb,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.social_integrations to authenticated;
grant all on public.social_integrations to service_role;
alter table public.social_integrations enable row level security;
create policy "admins read social integrations" on public.social_integrations for select to authenticated using (public.is_admin((select auth.uid())));
create policy "admins insert social integrations" on public.social_integrations for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update social integrations" on public.social_integrations for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete social integrations" on public.social_integrations for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger social_integrations_set_updated_at before update on public.social_integrations for each row execute function public.set_updated_at();
insert into public.social_integrations (platform) values ('instagram'), ('facebook'), ('youtube'), ('tiktok'), ('whatsapp');

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  keys jsonb not null,
  categories text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
alter table public.push_subscriptions enable row level security;
create policy "admins read push subscriptions" on public.push_subscriptions for select to authenticated using (public.is_admin((select auth.uid())));
create policy "admins delete push subscriptions" on public.push_subscriptions for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger push_subscriptions_set_updated_at before update on public.push_subscriptions for each row execute function public.set_updated_at();

create table public.reader_notifications (
  id uuid primary key default gen_random_uuid(),
  article_id uuid references public.articles(id) on delete set null,
  title text not null,
  message text not null,
  image_url text,
  status text not null default 'draft',
  created_by uuid references public.profiles(id) on delete set null,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index reader_notifications_article_id_idx on public.reader_notifications(article_id);
create index reader_notifications_created_by_idx on public.reader_notifications(created_by);
grant select, insert, update, delete on public.reader_notifications to authenticated;
grant all on public.reader_notifications to service_role;
alter table public.reader_notifications enable row level security;
create policy "admins read reader notifications" on public.reader_notifications for select to authenticated using (public.is_admin((select auth.uid())));
create policy "admins insert reader notifications" on public.reader_notifications for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update reader notifications" on public.reader_notifications for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete reader notifications" on public.reader_notifications for delete to authenticated using (public.is_admin((select auth.uid())));

create table public.institutional_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  content text not null,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.institutional_pages to anon;
grant select, insert, update, delete on public.institutional_pages to authenticated;
grant all on public.institutional_pages to service_role;
alter table public.institutional_pages enable row level security;
create policy "public reads published pages" on public.institutional_pages for select to anon using (published = true);
create policy "staff reads pages" on public.institutional_pages for select to authenticated using (published = true or public.is_admin((select auth.uid())));
create policy "admins insert pages" on public.institutional_pages for insert to authenticated with check (public.is_admin((select auth.uid())));
create policy "admins update pages" on public.institutional_pages for update to authenticated using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create policy "admins delete pages" on public.institutional_pages for delete to authenticated using (public.is_admin((select auth.uid())));
create trigger institutional_pages_set_updated_at before update on public.institutional_pages for each row execute function public.set_updated_at();
insert into public.institutional_pages (slug, title, content) values
('termos-de-uso', 'Termos de Uso', 'Ao utilizar o Jornal Popular, o visitante concorda em respeitar a legislação vigente, os direitos autorais e as regras de convivência do portal. Conteúdos enviados por leitores passam por análise editorial e não são publicados automaticamente.'),
('politica-de-privacidade', 'Política de Privacidade', 'O Jornal Popular trata dados pessoais conforme a Lei Geral de Proteção de Dados. Dados fornecidos em formulários são usados para a finalidade informada no momento do envio. Inscrições na newsletter exigem consentimento e podem ser canceladas a qualquer momento.'),
('contato', 'Contato', 'Utilize a página Envie sua Matéria para encaminhar informações à redação. Solicitações de correção também podem ser feitas na página de cada reportagem.'),
('publicidade', 'Publicidade', 'Para informações sobre espaços publicitários e condições comerciais, utilize os canais oficiais configurados pela administração do Jornal Popular.');

create table public.page_views (
  id uuid primary key default gen_random_uuid(),
  article_id uuid references public.articles(id) on delete cascade,
  path text not null,
  session_key text,
  referrer text,
  device text,
  duration_seconds integer not null default 0,
  created_at timestamptz not null default now()
);
create index page_views_article_id_idx on public.page_views(article_id);
create index page_views_created_at_idx on public.page_views(created_at desc);
grant select on public.page_views to authenticated;
grant all on public.page_views to service_role;
alter table public.page_views enable row level security;
create policy "admins read page views" on public.page_views for select to authenticated using (public.is_admin((select auth.uid())));
