-- 002: verðtafla og verðtilboð vistað með bókun (verð eru GERVIGILDI til bráðabirgða)
create table public.prices (
  leid text primary key check (char_length(leid) <= 120),
  verd int not null check (verd >= 0),
  min_pax int not null default 1 check (min_pax >= 1),
  max_pax int not null default 7 check (max_pax >= min_pax),
  updated_at timestamptz not null default now()
);
alter table public.prices enable row level security;
create policy "anyone reads prices" on public.prices for select to anon, authenticated using (true);
create policy "staff edits prices" on public.prices for all to authenticated using (public.is_staff()) with check (public.is_staff());
grant select on public.prices to anon, authenticated;
grant insert, update, delete on public.prices to authenticated;
insert into public.prices (leid, verd, min_pax, max_pax) values
  ('Frá Keflavíkurflugvelli', 22500, 1, 7), ('Til Keflavíkurflugvallar', 22500, 1, 7),
  ('Keflavíkurflugvöllur → Bláa lónið', 14000, 1, 7), ('Bláa lónið → Keflavíkurflugvöllur', 14000, 1, 7),
  ('Bláa lónið → Reykjavík', 22500, 1, 7), ('Reykjavík → Bláa lónið', 22500, 1, 7),
  ('Gullni hringurinn (frá og til Reykjavíkur)', 125000, 4, 6);

alter table public.bookings add column verd_tilbod int check (verd_tilbod is null or verd_tilbod >= 0);

-- Verðtilboð reiknað í gagnagrunninum; gildi frá vafranum er hunsað.
create or replace function public.bookings_set_quote() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.leid is distinct from old.leid or new.fjoldi is distinct from old.fjoldi then
    begin
      select p.verd into new.verd_tilbod from public.prices p
        where p.leid = new.leid and new.fjoldi between p.min_pax and p.max_pax;
      if not found then new.verd_tilbod := null; end if;
    exception when others then new.verd_tilbod := null;
    end;
  end if;
  return new;
end $$;
revoke all on function public.bookings_set_quote() from public, anon, authenticated;
create trigger bookings_quote before insert or update of leid, fjoldi on public.bookings
  for each row execute function public.bookings_set_quote();
