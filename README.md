# Gylfus ehf. – heimasíða og bókunarkerfi

Kyrrstæð síða (GitHub Pages) með Supabase-gagnagrunni.

- `index.html` – vefurinn og bókunarborð starfsmanna (`#admin`).
- `i18n.js` – textar á 8 tungumálum (vísir = `data-i`).
- `config.js` – Supabase-slóð og opinber (publishable) lykill.
- `supabase/001_bookings.sql` – töflur og aðgangsreglur.

Gestir mega aðeins skrá nýjar bókanir. Aðeins netföng í töflunni `staff` sjá og breyta bókunum.
Nýr starfsmaður: búa til notanda í Supabase (Authentication → Users) og bæta netfanginu í `staff`.
