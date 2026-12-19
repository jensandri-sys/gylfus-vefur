-- Bókanir Gylfus
create table public.staff (
  email text primary key check (email = lower(email)),
  name text,
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

create policy "staff read staff" on public.staff for select to authenticated using (public.is_staff());

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique check (char_length(ref) between 4 and 12),
  created_at timestamptz not null default now(),
  changed_at timestamptz,
  leid text not null check (char_length(leid) <= 120),
  nafn text not null check (char_length(nafn) between 1 and 120),
  simi text not null default '' check (char_length(simi) <= 40),
  flug text not null default '' check (char_length(flug) <= 20),
  fjoldi int not null default 1 check (fjoldi between 1 and 60),
  toskur int not null default 0 check (toskur between 0 and 60),
  stoll boolean not null default false,
  aldur text not null default '' check (char_length(aldur) <= 120),
  timi text not null check (char_length(timi) <= 25),
  stadur text not null default '' check (char_length(stadur) <= 300),
  annad text not null default '' check (char_length(annad) <= 2000),
  lang text not null default 'is' check (char_length(lang) <= 5),
  status text not null default 'ny' check (status in ('ny','stadfest','lokid','haett')),
  source text not null default 'Vefur' check (char_length(source) <= 30),
  driver text not null default '' check (char_length(driver) <= 120),
  verd text not null default '' check (char_length(verd) <= 40),
  note text not null default '' check (char_length(note) <= 2000)
);
create index bookings_timi_idx on public.bookings (timi);
alter table public.bookings enable row level security;

-- Gestir mega aðeins skrá nýja vefbókun, ekki lesa né breyta.
create policy "public can create web booking" on public.bookings for insert to anon, authenticated
  with check (status = 'ny' and source = 'Vefur' and driver = '' and verd = '' and note = '' and changed_at is null);
create policy "staff create any booking" on public.bookings for insert to authenticated with check (public.is_staff());
create policy "staff read bookings" on public.bookings for select to authenticated using (public.is_staff());
create policy "staff update bookings" on public.bookings for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff delete bookings" on public.bookings for delete to authenticated using (public.is_staff());

grant insert on public.bookings to anon;
grant select, insert, update, delete on public.bookings to authenticated;
grant select on public.staff to authenticated;

alter publication supabase_realtime add table public.bookings;

-- 002: upphafsstaður og áfangastaður
alter table public.bookings
  add column fra text not null default '' check (char_length(fra) <= 300),
  add column til text not null default '' check (char_length(til) <= 300);
