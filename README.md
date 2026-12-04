# SimpMusic Web – Dual Source

Statyczna aplikacja dla GitHub Pages. Nie wymaga backendu ani klucza Google API.

## Źródła
- **Audius**: wyszukiwanie przez publiczny REST API `api.audius.co/v1/tracks/search` oraz odtwarzanie przez endpoint stream. Większość odczytów działa bez credentials, ale limity i dostępność mogą się zmieniać.
- **SoundCloud**: anonimowe wyszukiwanie nie jest włączone. Oficjalne API wymaga danych aplikacji; możesz wkleić link do utworu, aby użyć oficjalnego widgetu SoundCloud.
- **YouTube**: nie jest używany do wyszukiwania. Możesz wkleić link, aby odtworzyć go w oficjalnym YouTube embed player. Reklamy i ograniczenia zależą od YouTube.
- **LRCLIB**: teksty piosenek bez klucza API.
- Ulubione i historia są przechowywane lokalnie w przeglądarce.

Nie można zagwarantować katalogu komercyjnego (np. wszystkich utworów Pezeta) ani bezreklamowego dostępu do każdego serwisu. Audius nie jest pełnym odpowiednikiem Spotify.

## Instalacja
Wgraj `index.html`, `style.css`, `app.js`, `README.md` do głównego katalogu repozytorium. GitHub → Settings → Pages → Deploy from a branch → main → /(root).

## Uwaga
Publiczne API mogą zmienić zasady CORS, limity lub dostępność. Odtwarzanie zależy od praw i dostępności konkretnego utworu.
