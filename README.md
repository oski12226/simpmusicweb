# SimpMusic Web — Dual Source

Darmowy, statyczny odtwarzacz muzyki do hostowania na GitHub Pages. Nie wymaga konta, backendu ani klucza API.

## Źródła

1. **Wikimedia Commons** — wyszukiwanie plików audio przez publiczne MediaWiki API. Bez reklam w samym pliku audio, ale dostępność i licencja zależą od konkretnego pliku. Zawsze sprawdź stronę pliku i warunki licencji przed ponownym wykorzystaniem.
2. **YouTube** — wyszukiwanie przez publiczne instancje Invidious, a odtwarzanie przez oficjalny YouTube IFrame Player. YouTube może wyświetlać reklamy, ograniczać odtwarzanie lub nie pozwalać na osadzenie danego filmu.

Aplikacja nie omija reklam, płatnych funkcji ani zabezpieczeń platform.

## Publikacja na GitHub Pages

1. Rozpakuj ZIP.
2. Otwórz repozytorium GitHub, w którym chcesz opublikować stronę.
3. Prześlij `index.html`, `style.css`, `app.js` i `README.md` do katalogu głównego repozytorium (nie sam folder nadrzędny).
4. Wejdź w **Settings → Pages**.
5. W sekcji **Build and deployment** wybierz **Deploy from a branch**.
6. Wybierz gałąź `main` i katalog `/ (root)`, następnie zapisz.
7. Po chwili strona będzie dostępna pod adresem GitHub Pages.

## Ważne ograniczenia

- Publiczne instancje Invidious są niezależnymi usługami. Mogą być przeciążone, wyłączone, blokować żądania z przeglądarki albo zmieniać API. Jeśli YouTube nie działa, otwórz Ustawienia i wklej adres działającej instancji Invidious.
- GitHub Pages jest hostingiem statycznym. Nie ma tu własnego serwera-proxy ani sekretów API.
- YouTube jest odtwarzany przez oficjalny iframe; reklamy i ograniczenia są kontrolowane przez YouTube.
- Katalog Commons jest mniejszy niż YouTube i zawiera różne rodzaje nagrań, nie tylko popularne piosenki.
- Playlisty, historia i ulubione są przechowywane w `localStorage` tej przeglądarki. Nie synchronizują się automatycznie między urządzeniami.
- Teksty są wyszukiwane przez LRCLIB; nie każdy utwór ma dostępny tekst.
- Aplikacja używa Google Fonts; jeśli czcionki zewnętrzne są zablokowane, użyje czcionek systemowych.

## Prywatność

Wyszukiwane hasła są wysyłane do wybranych źródeł (Wikimedia Commons i/lub skonfigurowana instancja Invidious). Odtwarzanie YouTube łączy się z usługami YouTube. Dane biblioteki pozostają lokalnie w przeglądarce.

## Pliki

- `index.html` — struktura aplikacji
- `style.css` — wygląd Liquid Glass
- `app.js` — wyszukiwanie, odtwarzanie, biblioteka i ustawienia
