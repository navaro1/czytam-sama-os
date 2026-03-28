# Czytam Sama - aplikacja do nauki czytania

Aplikacja do nauki czytania dla dzieci, oparta na metodzie sylabowej Cieszynskiej i algorytmie powtarzania FSRS.

## Instalacja na Windows

### 1. Zainstaluj Node.js

1. Wejdz na https://nodejs.org/
2. Pobierz wersje **LTS** (zielony przycisk)
3. Zainstaluj — klikaj "Next" na wszystkim, domyslne ustawienia sa OK
4. Sprawdz czy dziala — otwierasz **PowerShell** (lub CMD) i wpisujesz:

```
node --version
```

Powinno wyswietlic cos jak `v22.x.x`. Jesli nie — zrestartuj komputer i sprobuj ponownie.

### 2. Pobierz aplikacje

Otwierasz **PowerShell** i wpisujesz:

```
cd ~\Desktop
git clone https://github.com/navaro1/czytam-sama-os.git
cd czytam-sama-os
```

> Jesli nie masz gita: pobierz z https://git-scm.com/download/win i zainstaluj (domyslne ustawienia OK).

### 3. Zainstaluj zaleznosci

W tym samym terminalu (PowerShell), bedziesz w folderze `czytam-sama-os`:

```
npm install
```

To moze potrwac 1-2 minuty. Jesli zobaczysz jakies `WARN` — to normalne, zignoruj. Jesli zobaczysz `ERR!` — daj znac.

### 4. Uruchom aplikacje

```
npm run dev
```

Powinno wyswietlic cos jak:

```
Server running at http://localhost:3002
```

### 5. Otworz w przegladarce

Wejdz na: **http://localhost:3002**

Przy pierwszym uruchomieniu aplikacja poprosi o stworzenie profilu — wpisujesz imie dziecka i gotowe!

### 6. Nastepnym razem

Za kazdym razem, gdy chcesz uzyc aplikacji:

```
cd ~\Desktop\czytam-sama-os
npm run dev
```

I otwierasz http://localhost:3002 w przegladarce.

Ctrl+C w terminalu, zeby zamknac serwer.

## Instrukcja dla rodzica

### Jak dziala aplikacja?

Aplikacja uczy czytania **metoda sylabowa Cieszynskiej** — dziecko poznaje sylaby (PA, MA, KO...), potem wyrazy, a na koncu zdania. Algorytm **FSRS** (spaced repetition) decyduje kiedy ktora karta sie pojawi — karty trudniejsze wracaja czesciej, latwe rzadziej. Nie musisz sie tym zajmowac, aplikacja robi to automatycznie.

### Sesja nauki

Klikasz **"Cwiczmy!"** na ekranie glownym. Sesja trwa ok. 5-10 minut i sklada sie z kilku-kilkunastu kart.

Kazda **nowa** karta przechodzi przez 3 fazy:

1. **Powtarzanie** — czytasz na glos sylabe/wyraz, dziecko powtarza za Toba
2. **Rozumienie** — dziecko wskazuje poprawna sylabe sposrod 4 opcji ("Gdzie jest PA?")
3. **Nazywanie** — pokazujesz karte, dziecko czyta samodzielnie ("Co to jest?")

Karty juz znane pomijaja wczesniejsze fazy — im lepiej dziecko je zna, tym szybciej przechodzi.

Na koncu **oceniasz** odpowiedz dziecka trzema przyciskami:

- **Nie** (czerwony) — nie wie / zle
- **Tak** (niebieski) — dobrze, poprawnie
- **Latwe!** (zielony) — od razu, bez zastanowienia

~85-90% odpowiedzi powinno byc "Tak". "Latwe!" uzywaj gdy karta jest naprawde oczywista. Nie przejmuj sie bledami — to normalne.

Mozesz tez kliknac **"Powtarzamy"** zeby powtorzyc tylko karty do powtorki (bez nowych).

### Naklejki

Po kazdej ukoncznonej sesji dziecko dostaje **naklejke**. Zawsze — niezaleznie od wynikow. Naklejki zbieraja sie w zakladce **Naklejki** (ikona spinacza na dole ekranu). Dodatkowe naklejki za serie: 7, 14, 30, 60, 90 dni z rzedu.

### Ogrod

Zakladka **Ogrod** (ikona rosliny na dole) pokazuje postepy wizualnie. Kazdy zeszyt to grządka z rosnaca roslinka:

- Pusta ziemia → Sadzonka → Roslinaka → Doniczka → Kwiat → Pelny rozkwit

Im wiecej kart z danego zeszytu dziecko opanuje, tym bardziej roslinaka kwitnie.

### Zeszyty i postep

Materialy sa podzielone na **18 zeszytow** (od prostych samoglosek po zdania). Zeszyt 1 jest odblokowany od poczatku. Nastepne odblokowuja sie gdy dziecko opanuje ~80% kart z obecnego zeszytu — aplikacja Ci to zasugeruje na ekranie glownym, a Ty decydujesz czy odblokowac.

### Ustawienia (panel rodzica)

Zeby wejsc w ustawienia: **przytrzymaj ikone zebatki** (na dole ekranu) przez 3 sekundy. To zabezpieczenie zeby dziecko przypadkiem nie zmienilo ustawien.

W ustawieniach mozesz:

- **Imie dziecka** — zmiana wyswietlanego imienia
- **Nowe karty na sesje** (1-5, domyslnie 2) — ile nowych kart na sesje
- **Maks. kart na sesje** (5-20, domyslnie 12) — limit kart w sesji
- **Czas sesji** (5-15 min, domyslnie 10) — po tym czasie sesja sie konczy
- **Efekty dzwiekowe** — wlacz/wylacz dzwieki
- **Motyw ogrodu** — Jednorozec lub Baletnica (dekoracja rozkwitlych rozslin)
- **Recznie odblokuj zeszyt** — jesli chcesz pominac automatyczna sugestie
- **Eksport/import danych** — backup plikow z postepami
- **Optymalizator FSRS** — po 500+ powtorkach mozna dostroic algorytm do dziecka (zaawansowane, nie musisz ruszac)
- **Zmien/usun profil** — przejdz na inny profil lub usun obecny

### Statystyki

Na ekranie glownym klikasz **"Cwiczmy!"** i po zakonczeniu sesji widzisz podsumowanie. Pelne statystyki (wykresy, tabele, trudne karty) sa dostepne w panelu **Dashboard** — wejdziesz tam przez ustawienia.

Dashboard pokazuje m.in.:
- Wykres postepow (ile kart opanowanych w czasie)
- Procent ukonczenia kazdego zeszytu
- Liste kart z ktorymi dziecko ma trudnosc — mozesz je wstrzymac lub zresetowac

### Profile

Mozesz stworzyc kilka profili dla roznych dzieci. Kazde dziecko ma osobne postepy, naklejki i ogrod. Nowy profil tworzysz przytrzymujac "+" w ekranie wyboru profili.

### Wazne zasady

- **Sesje sa krotkie** — lepiej 5 minut codziennie niz 30 minut raz w tygodniu
- **Nie pokazuj dziecku bledow** — aplikacja nie wyswietla wynikow procentowych
- **Naklejki sa za ukonczenie sesji**, nie za wynik — kazda proba sie liczy
- **Nie spiesz sie z odblokowywaniem zeszytow** — poczekaj az aplikacja zasugeruje gotowsc

## Aktualizacja

Jesli pojawi sie nowa wersja:

```
cd ~\Desktop\czytam-sama-os
git pull
npm install
npm run dev
```

## Rozwiazywanie problemow

### "npm install" nie dziala / blad z better-sqlite3

Potrzebujesz narzedzi do kompilacji natywnych modulow. W **PowerShell jako Administrator**:

```
npm install -g windows-build-tools
```

Albo zainstaluj **Visual Studio Build Tools** z https://visualstudio.microsoft.com/visual-cpp-build-tools/ — wybierz "Desktop development with C++".

Po instalacji sprobuj ponownie `npm install`.

### Port 3002 jest zajety

Mozesz zmienic port:

```
$env:PORT="3003"; npm run dev
```

### Dane / postepy

Wszystkie postepy sa zapisywane lokalnie w folderze `data/`. Zeby zaczac od nowa — usun folder `data/` i zrestartuj aplikacje.
