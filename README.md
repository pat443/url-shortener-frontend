# Krajšalnik povezav — Čelni del (React + Vite)

Čelni del študentskega projekta **Krajšalnik povezav** (React 19, TypeScript `strict`, Vite, React Query, `react-hook-form`, `zod`, `react-router-dom`, `qrcode`).

- **Repozitorij zaledja:** https://github.com/pat443/url-shortener-backend
- **Produkcijski naslov aplikacije:** https://pat443.github.io (prosta domena `https://krajsalnik.is-a.dev` po odobritvi); načrt Vercela glej spodaj
- **Načrt in dokumentacija zaledja (vključno z ADR, diagrami in wireframi):** https://github.com/pat443/url-shortener-backend/tree/main/docs

## Lokalni zagon od nič

**Pogoji:** Node.js 22+ (CI uporablja Node 22), npm in delujoče zaledje (glej [README zaledja](https://github.com/pat443/url-shortener-backend#lokalni-zagon-od-nič): PostgreSQL, `npm run migration:run`, `npm run seed`, `npm run start:dev`).

1. Pripravi okoljske spremenljivke (`.env` ni v git repozitoriju):

   ```powershell
   Copy-Item .env.example .env
   ```

   Privzeto je `VITE_API_URL=http://localhost:3000` (naslov lokalnega zaledja). V produkciji na Vercelu nastavi `VITE_API_URL` na javni naslov zaledja. Neobvezna spremenljivka `VITE_API_CONFIG_URL` omogoči izvajalno odkrivanje naslova API-ja iz sveže JSON konfiguracije (`{ "apiUrl": "...", "fallbackApiUrls": ["..."] }`); glej razdelek Produkcija in deploy. Druge spremenljivke niso potrebne; v `VITE_*` se nikoli ne shranjujejo skrivnosti.

2. Namesti pakete:

   ```bash
   npm install
   ```

3. Zaženi razvojni strežnik:

   ```bash
   npm run dev
   ```

   Aplikacija teče na `http://localhost:5173` (isti naslov mora biti v `FRONTEND_URL` zaledja zaradi CORS in preusmeritev).

4. Preveri kakovost in produkcijsko gradnjo:

   ```bash
   npm run lint     # tsc -b --noEmit (strogi TypeScript, brez any)
   npm run build    # tsc -b && vite build (izhod v dist/)
   npm run preview  # lokalni predogled produkcijske gradnje
   ```

## Testni uporabniki (S-31)

Uporabnike ustvari seed skripta zaledja (`npm run seed` v mapi `backend`); vsi podatki so izmišljeni.

- **Navaden uporabnik (`USER`):** `test@example.com` / `zamenjaj-geslo-testnega-uporabnika` — lokalne privzete vrednosti iz `backend/.env.example` (`TEST_USER_EMAIL`, `TEST_USER_PASSWORD`); ustvari se le, če sta v `.env` zaledja nastavljeni obe spremenljivki.
- **Skrbnik (`ADMIN`):** `admin@example.com` / `zamenjaj-geslo-admina` — lokalne privzete vrednosti iz `backend/.env.example` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). V produkciji se uporabita lastni skrivni gesli, skrbniško geslo pa se predavatelju sporoči ločeno in ni v repozitoriju.
- **Nov uporabnik:** registriraj se na `/register` (vloga je vedno `USER`).

Po prijavi kot skrbnik se v glavni navigaciji prikaže povezava **Prijave** (`/admin`).

## Poti in zasloni

| Pot | Zaslon | Opis |
|---|---|---|
| `/` | Domača stran | Predstavitev storitve, oznaka študentskega projekta in povezavi na prijavo/registracijo. |
| `/login`, `/register` | Prijava / registracija | Obrazca z validacijo (Zod + `react-hook-form`), prikaz napak API-ja (vključno z `429` in `Retry-After`). |
| `/links` | U1 — Moje povezave | Seznam lastnih povezav s stranjenjem (`?page=&limit=`, `X-Total-Count`), obrazec za ustvarjanje (ciljni URL, lastna koda, geslo, potek, `maxClicks`), kopiranje kratke povezave, QR koda, statistika, urejanje, brisanje. |
| `/links/:id/edit` | Urejanje povezave | Obrazec za urejanje; izpraznjena neobvezna polja počistijo omejitev (`null`). |
| `/links/:id/stats` | U2 — Statistika | Povzetek klikov, različni obiskovalci, boti, kliki po dnevih (stolpčni prikaz), razčlenitev po napravah in virih; obdobje `od`/`do` v `Europe/Ljubljana`, stikalo »Vključi bote in predoglede« (ADR-003). |
| `/unlock/:code` | Odklepanje gesla (R7) | Vnos gesla za zaščiteno povezavo; po pravilnem geslu preusmeri na ciljni URL. |
| `/report/:code` | Prijava zlorabe (E5) | Obrazec z razlogom (5–1000 znakov) → `POST /r/:code/report`. |
| `/error` | U3 — Napaka | Prijazen zaslon za `404` in `410` (preusmeritev iz zaledja po ADR-008); prikaže kodo in povezavi na začetno stran ter prijavo zlorabe. |
| `/admin` | V2 — Prijave (samo `ADMIN`) | Seznam prijav zlorab s filtrom `OPEN`/`RESOLVED` in stranjenjem; ogled povezave, gumb za onemogočitev povezave in za rešitev prijave (ADR-007). |
| `*` | 404 | Stran ne obstaja. |

Vse strani z podatki podpirajo **štiri stanja** (S-14): nalaganje, napaka z gumbom za ponovitev, prazno stanje in prikaz podatkov (skupna komponenta `src/components/QueryState.tsx`). Zaščitene strani uporabljajo `RequireAuth`/`RequireAdmin`; ob poteklem ali neveljavnem JWT se uporabnik odjavi in preusmeri na prijavo.

## Uporabniški vmesnik in dostopnost

- **Odzivnost (S-15):** brez vodoravnega drsnika pri širinah `375 px` in `1280 px`; mreže in orodne vrstice se prelomijo v stolpec.
- **Dotlečne tarče (S-15):** vsi gumbi, povezave v navigaciji in obrazci imajo najmanj `44 × 44 px` (`min-height`/`min-width` v `src/index.css`).
- **Dostopnost (S-16):** vsako vnosno polje ima `<label htmlFor>`, obrazci uporabljajo `aria-invalid`/`aria-describedby` in `role="alert"`, viden je `:focus-visible` obris, modal QR kode ima `role="dialog"`, zapiranje z `Esc` in past na fokusu, na vrhu je povezava »Preskoči na glavno vsebino«; barvne kombinacije dosegajo kontrast vsaj `4,5 : 1`.
- **Časovni pas (S-12):** vsi datumi in ure iz API-ja (ISO 8601 UTC) se prikažejo v `Europe/Ljubljana` prek `src/utils/date.ts`; datumski filtri statistike se pretvorijo v meje dneva v tem pasu.
- **Oznaka projekta (S-25):** v nogi vsake strani piše »Študentski projekt · Uporabljeni so izključno izmišljeni osebni podatki«; vsi podatki so izmišljeni.
- **Brez zunanje knjižnice za grafe:** stolpčni prikaz po dnevih in razčlenitve so izdelani z dostopnimi seznami in CSS-om.

## Struktura projekta

```text
frontend/
  src/
    api/            # client.ts (fetch, ApiRequestError, X-Total-Count), types.ts
    auth/           # shramba žetona v localStorage, AuthContext, RequireAuth/RequireAdmin
    components/     # QueryState (4 stanja), QrModal
    features/links/ # CreateLinkForm, EditLinkForm, LinkCard
    pages/          # Home, Login, Register, Links, EditLink, Stats, Unlock, Report, Error, Admin, NotFound
    schemas/        # Zod sheme (auth, link, report, unlock) — usklajene z DTO zaledja
    utils/          # date.ts (Europe/Ljubljana)
    App.tsx         # poti, glava z navigacijo, noga z oznako projekta
    index.css       # celoten odzivni in dostopni slog
  vercel.json       # SPA rewrite (globoke povezave po osvežitvi)
```

## Produkcija in deploy

- **Vercel:** framework Vite, build `npm run build`, izhodna mapa `dist`, okoljska spremenljivka `VITE_API_URL` = javni naslov zaledja na Renderju. [`vercel.json`](./vercel.json) prepiše vse poti na `/index.html`, da globoke povezave (npr. `/unlock/:code`, `/links/:id/stats`) po osvežitvi vrnejo `200` (S-19).
- **Izvajalno odkrivanje API-ja (brez ponovne gradnje):** ob nalaganju (`src/api/resolveApiBase.ts`) aplikacija prebere `api-config.json` ob strani (`apiUrl` + `fallbackApiUrls`) in, če je nastavljena `VITE_API_CONFIG_URL`, še svežo kopijo istega JSON-a (npr. GitHub Contents API z glavo `Accept: application/vnd.github.raw+json`). Vse kandidate vzporedno preizkusi prek `GET /health` (`status: ok`, `database: up`) in izbere prvega delujočega po vrstnem redu; če noben ne odgovori, uporabi prvega in prikaže običajno stanje napake z gumbom za ponovni poskus. Tako ista zgrajena datoteka deluje tudi po spremembi javnega tunela, brez čakanja na Cache-Control GitHub Pages ali osvežitev predpomnilnika brskalnika. Za privzeti lokalni razvoj konfiguracija ni potrebna (uporabi se `VITE_API_URL`).
- **CORS in preusmeritve:** produkcijsko domeno Vercela vpiši v `FRONTEND_URL` zaledja (zaledje dovoli samo te domene in tja preusmerja `/unlock/:code` in `/error`).
- **CI:** [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) ob pushu/PR na `main` izvede `npm ci`, `npm run lint` in `npm run build`.
- **Brezplačni nivo Vercela:** glej ADR-006 v dokumentaciji zaledja.
