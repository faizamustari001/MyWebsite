-- Run this once in Supabase SQL Editor after schema.sql.
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(), name text unique not null,
  location text not null, opening_hours text not null default '9:00 AM - 8:00 PM',
  active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.branches enable row level security;
drop policy if exists "authenticated users can read branches" on public.branches;
create policy "authenticated users can read branches" on public.branches for select to authenticated using (true);
drop policy if exists "admins manage branches" on public.branches;
create policy "admins manage branches" on public.branches for all to authenticated
using (coalesce(auth.jwt()->'user_metadata'->>'role','')='admin')
with check (coalesce(auth.jwt()->'user_metadata'->>'role','')='admin');
drop policy if exists "admins manage books" on public.books;
create policy "admins manage books" on public.books for all to authenticated
using (coalesce(auth.jwt()->'user_metadata'->>'role','')='admin')
with check (coalesce(auth.jwt()->'user_metadata'->>'role','')='admin');
drop policy if exists "admins read all loans" on public.loans;
create policy "admins read all loans" on public.loans for select to authenticated
using (coalesce(auth.jwt()->'user_metadata'->>'role','')='admin');
drop policy if exists "admins read all reservations" on public.reservations;
create policy "admins read all reservations" on public.reservations for select to authenticated
using (coalesce(auth.jwt()->'user_metadata'->>'role','')='admin');

create or replace function public.admin_dashboard_stats() returns jsonb
language plpgsql security definer set search_path=public,auth as $$
begin
 if coalesce(auth.jwt()->'user_metadata'->>'role','')<>'admin' then raise exception 'Admin access required.'; end if;
 return jsonb_build_object(
  'members',(select count(*) from auth.users), 'books',(select count(*) from public.books),
  'copies',(select coalesce(sum(total_copies),0) from public.books),
  'available',(select coalesce(sum(available_copies),0) from public.books),
  'active_loans',(select count(*) from public.loans where returned_at is null),
  'overdue',(select count(*) from public.loans where returned_at is null and due_date<now()),
  'reservations',(select count(*) from public.reservations where status in ('waiting','ready')));
end; $$;

create or replace function public.admin_list_users()
returns table(user_id uuid, joined_at timestamptz, account_role text)
language plpgsql security definer set search_path=public,auth as $$
begin
 if coalesce(auth.jwt()->'user_metadata'->>'role','')<>'admin' then raise exception 'Admin access required.'; end if;
 return query select u.id,u.created_at,coalesce(u.raw_user_meta_data->>'role','user') from auth.users u order by u.created_at desc;
end; $$;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
insert into public.branches(name,location,opening_hours) values
('Central Library','City Center','9:00 AM - 8:00 PM'),('Northside Branch','North District','10:00 AM - 7:00 PM'),
('Riverside Branch','River Road','10:00 AM - 7:00 PM'),('Mobile Library','Community Route','Schedule based')
on conflict(name) do nothing;
