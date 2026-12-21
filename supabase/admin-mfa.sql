create table if not exists public.cakirov_admin_mfa (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  factor_id uuid not null unique
);

alter table public.cakirov_admin_mfa enable row level security;
revoke all on public.cakirov_admin_mfa from public, anon, authenticated;
grant select, insert on public.cakirov_admin_mfa to service_role;
