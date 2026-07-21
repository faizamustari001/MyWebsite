create extension if not exists pgcrypto;

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  isbn text unique not null,
  category text not null default 'General',
  total_copies integer not null default 1 check (total_copies >= 0),
  available_copies integer not null default 1 check (available_copies >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  borrowed_at timestamptz not null default now(),
  due_date timestamptz not null default (now() + interval '14 days'),
  returned_at timestamptz,
  renew_count integer not null default 0 check (renew_count between 0 and 2)
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting','ready','cancelled','fulfilled')),
  created_at timestamptz not null default now()
);

alter table public.books enable row level security;
alter table public.loans enable row level security;
alter table public.reservations enable row level security;

drop policy if exists "authenticated users can read books" on public.books;
create policy "authenticated users can read books" on public.books for select to authenticated using (true);
drop policy if exists "members can read own loans" on public.loans;
create policy "members can read own loans" on public.loans for select to authenticated using (auth.uid() = user_id);
drop policy if exists "members can read own reservations" on public.reservations;
create policy "members can read own reservations" on public.reservations for select to authenticated using (auth.uid() = user_id);

create or replace function public.borrow_book(p_book_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_loan_id uuid;
begin
  if exists(select 1 from loans where user_id = auth.uid() and book_id = p_book_id and returned_at is null) then raise exception 'You already borrowed this book.'; end if;
  update books set available_copies = available_copies - 1 where id = p_book_id and available_copies > 0;
  if not found then raise exception 'No copy is currently available.'; end if;
  insert into loans(user_id, book_id) values(auth.uid(), p_book_id) returning id into new_loan_id;
  return new_loan_id;
end; $$;

create or replace function public.renew_loan(p_loan_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update loans set due_date = due_date + interval '14 days', renew_count = renew_count + 1
  where id = p_loan_id and user_id = auth.uid() and returned_at is null and renew_count < 2;
  if not found then raise exception 'This loan cannot be renewed.'; end if;
end; $$;

create or replace function public.reserve_book(p_book_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_reservation_id uuid;
begin
  if exists(select 1 from reservations where user_id = auth.uid() and book_id = p_book_id and status in ('waiting','ready')) then raise exception 'You already reserved this book.'; end if;
  insert into reservations(user_id, book_id) values(auth.uid(), p_book_id) returning id into new_reservation_id;
  return new_reservation_id;
end; $$;

grant execute on function public.borrow_book(uuid) to authenticated;
grant execute on function public.renew_loan(uuid) to authenticated;
grant execute on function public.reserve_book(uuid) to authenticated;

insert into public.books(title,author,isbn,category,total_copies,available_copies) values
('The Midnight Library','Matt Haig','9780525559498','Fiction',8,5),
('Pachinko','Min Jin Lee','9781455563920','Historical Fiction',6,3),
('Braiding Sweetgrass','Robin Wall Kimmerer','9781571313560','Nature',5,2),
('The Creative Act','Rick Rubin','9780593652886','Creativity',4,0),
('Orbital','Samantha Harvey','9780802163622','Fiction',7,4),
('James','Percival Everett','9780385550369','Fiction',6,2),
('The Women','Kristin Hannah','9781250178633','Historical Fiction',8,6),
('Small Things Like These','Claire Keegan','9780802158741','Fiction',5,1)
on conflict (isbn) do nothing;
