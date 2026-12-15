# ToolHive – landing (Radix Themes)

Ta sama strona co `index.html` piętro wyżej, tylko zbudowana w React + [Radix Themes](https://www.radix-ui.com/themes).
Stara wersja HTML zostaje bez zmian.

## Jak uruchomić (pierwszy raz)

Potrzebujesz Node.js (sprawdź w Terminalu: `node -v`; jeśli brak, zainstaluj wersję LTS z nodejs.org).

1. Otwórz Terminal i wejdź do folderu:
   `cd ~/Desktop/Toolhive/toolhive-radix`
2. Zainstaluj paczki (tylko raz, ok. minuty):
   `npm install`
3. Uruchom podgląd:
   `npm run dev`
4. Otwórz w przeglądarce adres, który się pojawi (zwykle http://localhost:5173).
   Zmiany w plikach widać od razu. Zatrzymanie: Ctrl+C w Terminalu.

## Co gdzie jest

- `src/config.ts` – adres formularza MailerLite (MAILERLITE_FORM_URL), nazwy pól MailerLite, ID Meta Pixela (META_PIXEL_ID) i e-mail kontaktowy.
- `src/tracking.ts` – zgoda na cookies, Meta Pixel (ładowany dopiero po „Akceptuję”) i odczyt UTM z linku.
- `src/App.tsx` – treść i układ strony (teksty, sekcje).
- `src/theme.css` – paleta „Warsztat z iskrą”, fonty, ciemne hero, paski.
- `public/assets/` – tu wrzuć zdjęcia i wideo: `hero.jpg`, `hero.mp4`, `1.jpg`, `2.jpg`, `3.jpg`, `founder.jpg`.

## Publikacja na GitHub Pages (do testów)

Projekt jest gotowy: plik `.github/workflows/deploy.yml` sam buduje i publikuje stronę po każdym wysłaniu zmian.

**Pierwszy raz:**
1. Na github.com kliknij **New repository**, nadaj nazwę (np. `toolhive-landing`), wybierz **Public** i nie zaznaczaj README.
2. W Terminalu, w tym folderze:
   ```
   git init
   git add .
   git commit -m "Landing ToolHive"
   git branch -M main
   git remote add origin https://github.com/TWOJ-LOGIN/toolhive-landing.git
   git push -u origin main
   ```
3. W repozytorium: **Settings → Pages → Source: GitHub Actions**.
4. Wejdź w zakładkę **Actions** i poczekaj na zielony znaczek (ok. 1 min). Strona będzie pod adresem
   `https://TWOJ-LOGIN.github.io/toolhive-landing/`.

**Kolejne zmiany:** `git add .` → `git commit -m "opis zmiany"` → `git push`. Strona odświeży się sama.

Uwaga: do repozytorium trafiają tylko zmniejszone zdjęcia z `public/assets/web` (i `founder.jpg`). Ciężkie oryginały zostają tylko na Twoim komputerze.

## Publikacja (Netlify)

1. `npm run build` – gotowa strona pojawi się w folderze `dist`.
2. Przeciągnij folder `dist` na https://app.netlify.com/drop.
