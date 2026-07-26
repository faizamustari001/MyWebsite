-- Adds 100 varied demo books. Safe to run more than once.
with source as (
  select
    n,
    (array['Silent','Hidden','Last','Golden','Broken','Distant','Secret','Wild','Midnight','Forgotten','Paper','Emerald','Winter','Summer','Ancient','Little','Infinite','Northern','Restless','Bright'])[((n-1)%20)+1] as adjective,
    (array['Archive','Garden','Voyage','River','Library','Harbor','Mountain','City','Constellation','Letter'])[((n-1)%10)+1] as noun,
    (array['Avery Brooks','Mina Rahman','Elias Stone','Nora Bennett','Samira Khan','Julian Reed','Leila Morgan','Theo Clarke','Anika Sen','Miles Carter','Iris Foster','Daniel Kim','Zara Ahmed','Rowan Hayes','Nadia Cole','Jonas Wright','Maya Laurent','Arun Das','Sofia Bell','Noah Ellis'])[((n-1)%20)+1] as author,
    (array['Fiction','Mystery','History','Science','Biography','Fantasy','Technology','Nature','Poetry','Young Adult'])[((n-1)%10)+1] as category
  from generate_series(1,100) as n
), prepared as (
  select
    'The ' || adjective || ' ' || noun || case when n > 20 then ' ' || to_char(n,'FM000') else '' end as title,
    author,
    'NS-' || lpad(n::text,5,'0') as isbn,
    category,
    3 + (n % 8) as total_copies,
    greatest(0, (3 + (n % 8)) - (n % 5)) as available_copies
  from source
)
insert into public.books(title,author,isbn,category,total_copies,available_copies)
select title,author,isbn,category,total_copies,available_copies from prepared
on conflict (isbn) do update set
  title=excluded.title,
  author=excluded.author,
  category=excluded.category,
  total_copies=excluded.total_copies,
  available_copies=excluded.available_copies;

select category, count(*) as book_count
from public.books
group by category
order by category;
