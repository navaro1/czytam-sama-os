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
