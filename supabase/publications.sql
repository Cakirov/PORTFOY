create table if not exists public.cakirov_publications (
  id uuid primary key,
  content jsonb not null,
  listed boolean not null,
  featured boolean not null,
  published_at timestamptz,
  updated_at timestamptz not null
);

alter table public.cakirov_publications enable row level security;
revoke all on public.cakirov_publications from public, anon, authenticated;
grant select, insert, update on public.cakirov_publications to service_role;

create index if not exists cakirov_publications_listed_idx
  on public.cakirov_publications (published_at desc, id desc) where listed and published_at is not null;
create index if not exists cakirov_publications_featured_idx
  on public.cakirov_publications (published_at desc, id desc) where featured and published_at is not null;
