begin;

create schema if not exists cakirov_private;

create or replace function cakirov_private.is_publication_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal' = 'aal2', false)
    and exists (
      select 1 from public.cakirov_admin_mfa where owner_id = (select auth.uid())
    );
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
