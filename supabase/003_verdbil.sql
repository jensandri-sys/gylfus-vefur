-- 003: fleiri en eitt verðbil á sömu leið, og verðtilboð fest við skráningu.
-- EKKI KEYRT Á FRAMLEIÐSLUGRUNN fyrr en eigandi samþykkir (sjá #2).
create extension if not exists btree_gist with schema extensions;

alter table public.prices drop constraint prices_pkey;
alter table public.prices add column id bigint generated always as identity primary key;
-- Verðbil sömu leiðar mega ekki skarast.
alter table public.prices add constraint prices_no_overlap
  exclude using gist (leid with =, int4range(min_pax, max_pax, '[]') with &&);

-- Gullni hringurinn (samþykkt af eiganda 19.12.2026): 1–3 = 95.000, 4–6 = 125.000, 7+ = tilboð.
insert into public.prices (leid, verd, min_pax, max_pax)
  values ('Gullni hringurinn (frá og til Reykjavíkur)', 95000, 1, 3);

-- Verðtilboð er reiknað einu sinni, við skráningu. Eldri tilboð haldast óbreytt þótt verðskrá
-- eða bókun breytist. null = „Óskaðu eftir tilboði“ (aldrei 0).
create or replace function public.bookings_set_quote() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.verd_tilbod := null;
  begin
    select p.verd into new.verd_tilbod from public.prices p
      where p.leid = new.leid and new.fjoldi between p.min_pax and p.max_pax
      limit 1;
  exception when others then new.verd_tilbod := null;
  end;
  return new;
end $$;
revoke all on function public.bookings_set_quote() from public, anon, authenticated;
drop trigger if exists bookings_quote on public.bookings;
create trigger bookings_quote before insert on public.bookings
  for each row execute function public.bookings_set_quote();
-- Starfsmenn mega ekki breyta vistuðu tilboði.
create or replace function public.bookings_keep_quote() returns trigger
language plpgsql set search_path = '' as $$
begin new.verd_tilbod := old.verd_tilbod; return new; end $$;
create trigger bookings_keep_quote before update on public.bookings
  for each row execute function public.bookings_keep_quote();
