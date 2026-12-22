begin;

create schema if not exists cakirov_private;

create table if not exists cakirov_private.publication_owner (
  singleton boolean primary key default true check (singleton),
  owner_id uuid not null references auth.users(id) on delete cascade
);
alter table cakirov_private.publication_owner enable row level security;
revoke all on cakirov_private.publication_owner from public, anon, authenticated;

create or replace function cakirov_private.is_publication_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from cakirov_private.publication_owner as owner
    join auth.users as account on account.id = owner.owner_id
    where owner.owner_id = (select auth.uid())
      and account.email_confirmed_at is not null
  ) and coalesce((select auth.jwt()) -> 'amr' @> '[{"method":"password"}]'::jsonb, false);
$$;

revoke all on schema cakirov_private from public;
grant usage on schema cakirov_private to authenticated;
revoke all on function cakirov_private.is_publication_admin() from public;
grant execute on function cakirov_private.is_publication_admin() to authenticated;

revoke all on public.cakirov_publications from public, anon, authenticated, service_role;
grant select on public.cakirov_publications to anon, authenticated;
grant insert, update on public.cakirov_publications to authenticated;

drop policy if exists "published entries are readable" on public.cakirov_publications;
create policy "published entries are readable" on public.cakirov_publications
  for select to anon, authenticated using (published_at is not null);

drop policy if exists "admin can read every entry" on public.cakirov_publications;
create policy "admin can read every entry" on public.cakirov_publications
  for select to authenticated using ((select cakirov_private.is_publication_admin()));

drop policy if exists "admin can insert entries" on public.cakirov_publications;
create policy "admin can insert entries" on public.cakirov_publications
  for insert to authenticated with check ((select cakirov_private.is_publication_admin()));

drop policy if exists "admin can update entries" on public.cakirov_publications;
create policy "admin can update entries" on public.cakirov_publications
  for update to authenticated
  using ((select cakirov_private.is_publication_admin()))
  with check ((select cakirov_private.is_publication_admin()));

commit;
