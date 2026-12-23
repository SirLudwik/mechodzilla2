# Uruchomienie gry na GitHub Pages — krok po kroku

Ta wersja jest przygotowana pod hosting na GitHubie: wszystkie ścieżki są
względne, service worker rejestruje się sam, a publikacja może dziać się
automatycznie po każdym pushu.

---

## Wariant A — publikacja automatyczna (Actions), zalecany

1. **Załóż repozytorium** na GitHubie (publiczne; nazwa dowolna, np. `mega-godzilla`).
   Nie dodawaj README ani .gitignore z panelu — pliki już masz.

2. **Wrzuć zawartość tego katalogu do głównego katalogu repo.**
   Ważne: `index.html` ma leżeć na samej górze, obok `css/`, `js/`, `assets/`.
   Nie wrzucaj samego katalogu nadrzędnego.

   W terminalu:

   ```bash
   cd <ten katalog>
   git init
   git add .
   git commit -m "MEGA GODZILLA v1.0"
   git branch -M main
   git remote add origin https://github.com/TWOJA-NAZWA/mega-godzilla.git
   git push -u origin main
   ```

   Albo przez stronę: **Add file → Upload files** i przeciągnij wszystko,
   pamiętając o katalogach `.github/` (ukryty na Linuksie i macOS).

3. **Włącz Pages raz**: `Settings → Pages → Source: GitHub Actions`.
   Plik `.github/workflows/pages.yml` zrobi resztę przy każdym pushu.

4. **Odbierz adres**: `https://TWOJA-NAZWA.github.io/mega-godzilla/`
   (zakładka `Actions` pokazuje postęp, `Settings → Pages` — gotowy link).

5. **Na telefonie**: otwórz adres w Chrome → menu ⋮ → **Dodaj do ekranu głównego**.
   Gra dostanie ikonę, wystartuje w pełnym ekranie i będzie działać bez internetu.

---

## Wariant B — bez Actions, ręcznie

Jeśli nie chcesz używać workflowów, wystarczy gałąź:

`Settings → Pages → Source: Deploy from a branch → Branch: main / (root) → Save`

Adres będzie taki sam. Plik `.github/workflows/pages.yml` możesz wtedy usunąć.

---

## Co sprawdzić, jeśli coś nie działa

| Objaw | Przyczyna | Rozwiązanie |
| --- | --- | --- |
| Zamiast gry lista plików | `index.html` nie jest w głównym katalogu repo | przenieś pliki do katalogu głównego |
| Pusta, czarna strona | moduły ES zablokowane przez CORS | otwórz przez `https://…`, nie przez `file://` |
| Gra działa, ale nie da się zainstalować | brak HTTPS albo service worker nie wystartował | sprawdź `Settings → Pages` i konsolę w F12 |
| Brak ikon | nie wgrano katalogu `assets/icons/` | wgraj go ponownie, zachowując nazwy plików |
| Stara wersja po aktualizacji | cache service workera | w Chrome: F12 → Application → Service Workers → Unregister |

---

## Test lokalny przed wgraniem

Moduły ES nie działają z `file://`, więc potrzebny jest lokalny serwer:

```bash
cd <ten katalog>
python3 -m http.server 8080
```

Wejdź na `http://localhost:8080`. Na komputerze możesz też podejrzeć interfejs
dotykowy, dodając `?touch=1` do adresu.

---

## Kontrola kodu

Workflow `.github/workflows/check.yml` przy każdym pushu sprawdza składnię
wszystkich modułów i to, czy importy pokrywają się z eksportami. Ten sam test
możesz uruchomić lokalnie:

```bash
node tools/check-imports.mjs
```

Wynik `OK — sprawdzono N plików, brak problemów` i kod wyjścia `0` oznacza,
że moduły są spójne. To nie jest test rozgrywki — mechanikę sprawdzasz, grając.
