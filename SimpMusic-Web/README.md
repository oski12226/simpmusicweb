# SimpMusic Web — Liquid Edition

Niezależny, przeglądarkowy projekt społecznościowy inspirowany funkcjonalnością odtwarzaczy muzycznych. To nie jest oficjalne wydanie SimpMusic ani produkt powiązany z jego twórcami.

## Uruchomienie na GitHub Pages

1. Rozpakuj archiwum.
2. Wgraj `index.html`, `style.css` i `app.js` do głównego katalogu repozytorium.
3. W GitHub przejdź do **Settings → Pages**.
4. Wybierz **Deploy from a branch**, gałąź `main` i katalog `/ (root)`.
5. Zapisz. Po publikacji otwórz adres Pages.

## Wyszukiwanie

Wyszukiwanie używa YouTube Data API v3. Utwórz projekt w Google Cloud, włącz YouTube Data API v3, wygeneruj klucz API i wklej go w Ustawieniach aplikacji.

**Bezpieczeństwo klucza:** aplikacja statyczna nie może ukryć klucza API. Ogranicz go w Google Cloud do YouTube Data API v3, ustaw limity i nie używaj klucza z uprawnieniami do innych usług. Każdy odwiedzający może odczytać klucz zapisany po stronie przeglądarki.

## Funkcje w tej wersji

- Liquid Glass UI, responsywny układ
- wyszukiwanie filmów muzycznych przez YouTube Data API
- odtwarzanie przez oficjalny YouTube IFrame Player
- kolejka, historia, ulubione i playlisty w localStorage
- wyszukiwanie tekstów przez LRCLIB
- podstawowe sterowanie odtwarzaniem, głośnością i pozycją

## Ograniczenia

- To statyczna strona GitHub Pages — nie ma własnego backendu ani synchronizacji między urządzeniami.
- Odtwarzanie realizuje oficjalny osadzony odtwarzacz YouTube. Mogą być widoczne jego ograniczenia, reklamy, regionalne blokady lub ograniczenia danego filmu.
- Nie ma odtwarzania w tle gwarantowanego jak w natywnej aplikacji.
- Korektor EQ nie jest dostępny dla dźwięku z zewnętrznego, cross-origin iframe YouTube.
- Teksty zależą od dostępności w LRCLIB i mogą nie być zsynchronizowane.
- Klucz YouTube API jest przechowywany lokalnie w przeglądarce.

## Licencja i nazwa

SimpMusic (oryginalny projekt) jest udostępniany na GPL-3.0. Ten prototyp zawiera nowo napisany kod interfejsu i integracji, nie kopiuje kodu Kotlin aplikacji. Jeśli później zostanie włączony kod źródłowy SimpMusic, należy zachować jego licencję GPL-3.0 i odpowiednie informacje o autorach. Nazwa „SimpMusic Web” w tym prototypie ma charakter opisowy; projekt jest nieoficjalny.
