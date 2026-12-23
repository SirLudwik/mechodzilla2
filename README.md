# MEGA GODZILLA v1.0 — Miasto w Gruzach

Wersja projektu: HTML5 + Canvas 2D + WebAudio, z pełnym podziałem na moduły.
Działa na desktopie (klawiatura + mysz) oraz na telefonie z Androidem
(drążek dotykowy + przyciski ekranowe), a po dodaniu do ekranu głównego —
offline, jako PWA.

---

## Uruchomienie

Gra używa modułów ES (`<script type="module">`), więc **nie zadziała z pliku
otwartego przez `file://`** — przeglądarka zablokuje importy. Potrzebny jest
serwer HTTP. Trzy najprostsze sposoby:

```bash
# Python (jest w każdym Linuksie i na macOS)
python3 -m http.server 8080

# Node
npx serve .

# PHP
php -S localhost:8080
```

Potem wchodzisz na `http://localhost:8080` — na komputerze, a na telefonie
pod adresem IP komputera w tej samej sieci Wi-Fi, np. `http://192.168.1.20:8080`.

### Publikacja i Android

Wrzuć cały katalog na dowolny hosting statyczny (GitHub Pages, Netlify, Vercel,
zwykły FTP). Strona **musi** chodzić po HTTPS, żeby działały service worker,
pełny ekran i instalacja jako aplikacja.

**Najszybsza droga: GitHub Pages.** Szczegółowa instrukcja — włącznie
z gotowym workflow, który publikuje grę po każdym pushu — jest w pliku
[`URUCHOM_NA_GITHUB.md`](URUCHOM_NA_GITHUB.md). W skrócie: wrzuć zawartość tego
katalogu do głównego katalogu repozytorium (żeby `index.html` leżał na samej
górze), ustaw `Settings → Pages → Source: GitHub Actions` i otwórz adres
`https://TWOJA-NAZWA.github.io/nazwa-repo/`.

Instalacja na Androidzie: otwórz adres w Chrome → menu ⋮ → **Dodaj do ekranu
głównego**. Gra dostanie własną ikonę, uruchomi się w pełnym ekranie i będzie
działać bez internetu.

---

## Struktura katalogów

```
gra/
├── index.html               # szkielet: canvas, HUD, ekrany, warstwa dotykowa
├── manifest.webmanifest     # metadane PWA (ikona, orientacja, pełny ekran)
├── sw.js                    # service worker — tryb offline
├── css/
│   ├── reset.css            # reset stylów
│   └── style.css            # HUD, karty ekranów, sterowanie dotykowe
├── js/
│   ├── main.js              # punkt wejścia: pętla gry, HUD, zdarzenia
│   ├── game.js              # cała logika rozgrywki
│   ├── render.js            # kamera, rysowanie świata, minimapa
│   ├── touch.js             # wykrywanie dotyku, pełny ekran, orientacja
│   ├── config.js            # WSZYSTKIE liczby balansu
│   └── engine/
│       ├── mathUtils.js     # clamp, lerp, kolizje, normalizacja kąta
│       ├── input.js         # klawiatura, mysz, drążek dotykowy
│       ├── world.js         # generator mapy (rzeki, mosty, budynki)
│       ├── audio.js         # syntezator WebAudio
│       └── sprites.js       # proceduralne sprite'y i tła
├── assets/
│   └── icons/               # ikony PWA i favicon
├── tools/
│   ├── make_icons.py        # generator ikon (opcjonalny, wymaga Pythona)
│   └── check-imports.mjs    # kontrola spójności modułów (Node)
├── .github/workflows/
│   ├── pages.yml            # automatyczna publikacja na GitHub Pages
│   └── check.yml            # kontrola składni i importów przy każdym pushu
└── URUCHOM_NA_GITHUB.md     # instrukcja publikacji krok po kroku
```

---

## Gdzie co zmienić

| Chcę zmienić… | Plik | Co konkretnie |
| --- | --- | --- |
| Tempo gry, HP, obrażenia | `js/config.js` | sekcje `TITAN`, `LASER`, `WAVE`, `UNITS` |
| Punktację i kombo | `js/config.js` | `POINTS`, `COMBO`, `REWARDS` |
| Częstotliwość power-upów | `js/config.js` | `POWERUP.buildingMin/Max`, `unitMin/Max` |
| Gęstość zabudowy, piętra | `js/config.js` | sekcja `MAP` |
| Wygląd tytana | `js/engine/sprites.js` | funkcja `buildTitan()` — kolory w `PALETTES` (`js/render.js`) |
| Wygląd pojazdów i helikoptera | `js/engine/sprites.js` | `buildVehicle()`, `heliSprite()` |
| Tło terenu i woda | `js/engine/sprites.js` | `groundTile()`, `waterTile()` |
| Interfejs, kolory, czcionki | `css/style.css` | zmienne w `:root` |
| Sterowanie dotykowe | `js/engine/input.js` | `bindTouch()` |

Klawisze `S`, `+`, `-` w `js/engine/sprites.js` nie występują — grafika jest
rysowana kodem, więc nie ma tu żadnych plików PNG do podmiany. Jeśli wolisz
własne obrazki, wystarczy podmienić ciała funkcji `buildTitan()` itd. na
`new Image()` + `drawImage`, reszta kodu zostaje bez zmian.

---

## Sterowanie

**Desktop**

| Akcja | Klawisz |
| --- | --- |
| Ruch | `W` `A` `S` `D` lub strzałki |
| Celowanie i laser | ruch myszą + lewy przycisk |
| Fala uderzeniowa | `Spacja`, `Shift` lub `X` |
| Pauza | `P` |
| Dźwięk wł./wył. | przycisk w HUD lub `M` |

**Telefon (Android)**

| Akcja | Gdzie |
| --- | --- |
| Ruch | drążek w lewym dolnym rogu |
| Celowanie i laser | prawa część ekranu — przytrzymaj palec |
| Fala uderzeniowa | przycisk **FALA** |
| Pauza | przycisk **PAUZA** |
| Pełny ekran | przycisk **PEŁNY EKRAN** |

Gra próbuje zablokować orientację poziomą; gdy przeglądarka tego nie wspiera
(iOS), na pionowym ekranie pokaże podpowiedź o obrocie telefonu.

Do testów na komputerze można wymusić interfejs dotykowy parametrem
`?touch=1`, a wyłączyć go przez `?touch=0`.

---

## Mechanika — zgodność z GDD v0.4

Wszystko z dokumentu projektowego zostało przeniesione:

- świat 3200 × 2200 px, dwie losowe rzeki i mosty omijające skrzyżowanie,
- tytan: 100 HP, 100 energii lasera, tarcza do 60, promień kolizji 34 px,
- laser: 22 energii/s, regeneracja 24/s, obrażenia 250/220/270/230 na sekundę,
- fala: promień 540 / 260 dmg, mega fala 980 / 850 dmg, cooldown 3,2 s,
- kombo: +0,25 za zniszczenie, maks. ×12, okno 3,6 s,
- punkty: budynek 150 + 35 × piętra, most 450, cywil 45, policja 120, helikopter 320,
- cywil leczy 3,5 HP, helikopter daje +14 energii,
- power-upy: co 3–5 budynków oraz co 15–25 jednostek,
- pętla map: premia 1500 × numer mapy, +25 HP i pełna energia po przejściu,
- jednostki: cywil 18 HP, radiowóz 42 HP (zasięg 620 px, 5,5 dmg),
  helikopter 75 + 12 × fala HP, 11 dmg, orbituje wokół celu.

Dodane ponad GDD:

- sterowanie dotykowe i przyciski ekranowe,
- skala widoku dopasowana do telefonu (świat lekko oddalony, światło dobrane do ekranu),
- limit cząsteczek i uproszczone rysowanie poza kadrem — wydajność na telefonie,
- zapis rekordu w `localStorage` (pozycja „Zapisywanie rekordów” z sekcji 7 GDD),
- magnes na power-upy w promieniu 150 px — na telefonie trudniej trafić palcem,
- PWA: instalacja na ekranie głównym i praca offline.

---

## Ikony PWA

W katalogu `assets/icons/` leżą trzy pliki PNG (`icon-192`, `icon-512`,
`icon-maskable-512`). Jeśli chcesz je wygenerować od nowa: `python3
tools/make_icons.py`, a gdy chcesz podmienić na własne — wystarczy zachować
nazwy i rozmiary z `manifest.webmanifest`.

---

## Znane ograniczenia

- Brak dźwięków w plikach — wszystko jest syntezowane w WebAudio, zgodnie z GDD.
- Service worker wymaga HTTPS (albo `localhost`); po `file://` gra nie wstanie.
- Pełny ekran i blokada orientacji zależą od przeglądarki; na iOS działa słabiej.
- Rekord zapisuje się lokalnie w przeglądarce — czyszczenie danych go usunie.
