-- Run once in Supabase SQL Editor after schema.sql.
drop policy if exists "librarians read all loans" on public.loans;
create policy "librarians read all loans" on public.loans for select to authenticated
using (coalesce(auth.jwt()->'user_metadata'->>'role','') in ('librarian','admin'));
drop policy if exists "librarians read all reservations" on public.reservations;
create policy "librarians read all reservations" on public.reservations for select to authenticated
using (coalesce(auth.jwt()->'user_metadata'->>'role','') in ('librarian','admin'));

create or replace function public.librarian_dashboard_stats() returns jsonb
language plpgsql security definer set search_path=public,auth as $$
begin
 if coalesce(auth.jwt()->'user_metadata'->>'role','') not in ('librarian','admin') then raise exception 'Librarian access required.'; end if;
 return jsonb_build_object(
  'members',(select count(*) from auth.users where coalesce(raw_user_meta_data->>'role','user')='user'),
  'checked_out_today',(select count(*) from public.loans where borrowed_at::date=current_date),
  'returned_today',(select count(*) from public.loans where returned_at::date=current_date),
  'active_loans',(select count(*) from public.loans where returned_at is null),
  'overdue',(select count(*) from public.loans where returned_at is null and due_date<now()),
  'reservations',(select count(*) from public.reservations where status in ('waiting','ready')));
end; $$;

create or replace function public.librarian_list_members()
returns table(user_id uuid,email text,joined_at timestamptz)
language plpgsql security definer set search_path=public,auth as $$
begin
 if coalesce(auth.jwt()->'user_metadata'->>'role','') not in ('librarian','admin') then raise exception 'Librarian access required.'; end if;
 return query select u.id,u.email::text,u.created_at from auth.users u
 where coalesce(u.raw_user_meta_data->>'role','user')='user' order by u.created_at desc;
end; $$;

create or replace function public.librarian_checkout(p_user_id uuid,p_book_id uuid) returns uuid
language plpgsql security definer set search_path=public,auth as $$
declare new_id uuid;
begin
 if coalesce(auth.jwt()->'user_metadata'->>'role','') not in ('librarian','admin') then raise exception 'Librarian access required.'; end if;
 if exists(select 1 from public.loans where user_id=p_user_id and book_id=p_book_id and returned_at is null) then raise exception 'Member already has this book.'; end if;
 update public.books set available_copies=available_copies-1 where id=p_book_id and available_copies>0;
 if not found then raise exception 'No copy is available.'; end if;
 insert into public.loans(user_id,book_id) values(p_user_id,p_book_id) returning id into new_id;
 return new_id;
end; $$;

create or replace function public.librarian_return_loan(p_loan_id uuid) returns void
language plpgsql security definer set search_path=public,auth as $$
declare returned_book uuid;
begin
 if coalesce(auth.jwt()->'user_metadata'->>'role','') not in ('librarian','admin') then raise exception 'Librarian access required.'; end if;
 update public.loans set returned_at=now() where id=p_loan_id and returned_at is null returning book_id into returned_book;
 if returned_book is null then raise exception 'Loan is already returned or missing.'; end if;
 update public.books set available_copies=least(total_copies,available_copies+1) where id=returned_book;
end; $$;

create or replace function public.librarian_update_reservation(p_reservation_id uuid,p_status text) returns void
language plpgsql security definer set search_path=public,auth as $$
begin
 if coalesce(auth.jwt()->'user_metadata'->>'role','') not in ('librarian','admin') then raise exception 'Librarian access required.'; end if;
 if p_status not in ('waiting','ready','cancelled','fulfilled') then raise exception 'Invalid status.'; end if;
 update public.reservations set status=p_status where id=p_reservation_id;
 if not found then raise exception 'Reservation not found.'; end if;
end; $$;

grant execute on function public.librarian_dashboard_stats() to authenticated;
grant execute on function public.librarian_list_members() to authenticated;
grant execute on function public.librarian_checkout(uuid,uuid) to authenticated;
grant execute on function public.librarian_return_loan(uuid) to authenticated;
grant execute on function public.librarian_update_reservation(uuid,text) to authenticated;
