# CLAUDE.md — Čelni del (Krajšalnik povezav)

Ta datoteka določa pravila, sklad, strukturo in omejitve za delo z AI v repozitoriju čelnega dela (React + Vite).

## 1. Tehnološki sklad (S-05)
- **Ogrodje:** React 19 + TypeScript (`strict: true`) + Vite
- **Prenos podatkov:** `@tanstack/react-query`
- **Obrazci in validacija:** `react-hook-form` + `@hookform/resolvers` + `zod` (pravila validacije ujemajoča z DTO na strežniku, S-08)
- **Usmerjanje:** `react-router-dom` (globoke povezave delujejo tudi ob osvežitvi prek SPA fallbacka, S-19)

## 2. Pravila uporabniškega vmesnika (S-14, S-15, S-16, S-25)
- **Štiri stanja:** Vsak pogled s podatki mora jasno obravnavati: nalaganje, napako z gumbom za ponovitev, prazno stanje in prikaz podatkov (S-14).
- **Odzivnost:** Brez vodoravnega drsnika pri širinah `375 px` in `1280 px`. Vse interaktivne tarče za dotik imajo najmanj `44 × 44 px` (S-15).
- **Dostopnost:** Vsako vnosno polje ima povezan `<label>`, celoten vmesnik je uporaben s tipkovnico (vidni `:focus-visible` obrisi), barvni kontrast besedila je najmanj `4,5 : 1` (S-16).
- **Časovni pas:** Vsi datumi in ure iz API (ISO 8601 UTC) se prikažejo v časovnem pasu `Europe/Ljubljana` (S-12).
- **Podatki in obvestilo:** Uporabljajo se izključno izmišljeni podatki. V nogi/glavi aplikacije jasno piše, da gre za študentski projekt (S-25).

## 3. Struktura map
```text
frontend/
  src/
    api/            # HTTP odjemalec, tipi napak (S-10), React Query ključi
    components/     # Ponovno uporabne UI komponente (stanja nalaganja/napake, dostopni gumbi/polja)
    features/       # Funkcionalni moduli (auth, links, stats, unlock, admin, report)
    pages/          # Strani za posamezne poti (U1, U2, U3, prijava, odklepanje, admin)
    schemas/        # Zod sheme, usklajene z zaledjem (S-08)
    utils/          # Oblikovanje časa (Europe/Ljubljana), QR pomočniki
```

## 4. Česa AI NE SME delati
1. **Ne uporabljaj `any`:** `strict: true` mora prevesti brez napak in brez `any` (S-05, S-06).
2. **Ne podvajaj različnih validacijskih pravil:** Zod sheme morajo natančno slediti pravilom zaledja (R1, R2, S-08).
3. **Ne shranjuj skrivnosti v kodo ali `VITE_*` spremenljivke:** V `.env.example` je le javni `VITE_API_URL` (S-21).
4. **Ne spusti katerega od 4 stanj pogleda:** Vsak pogled s poizvedbo ima loading, error + retry, empty in data (S-14).
5. **Ne puščaj neoznačenih polj ali premajhnih klik tarč:** Vsak `input` ima `label` + `htmlFor`, vsak gumb/povezava v mobilnem pogledu vsaj `44 × 44 px` (S-15, S-16).
6. **Ne spreminjaj API pogodb:** Čelni del se prilagaja pogodbi zaledja (S-04).
