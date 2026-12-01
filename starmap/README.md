# Interaktywna mapa gwiazd 3D — demo

Statyczna strona (HTML + JS), działa offline — wszystkie biblioteki i dane są lokalnie.

## Uruchomienie
    python3 -m http.server 8000
    # potem otwórz http://localhost:8000/
(Otwieranie index.html bezpośrednio z dysku nie zadziała — przeglądarki blokują moduły ES i fetch z file://.)

## Funkcje
- 12 098 gwiazd (najjaśniejsze ~12 tys. z katalogu HYG + wszystkie gwiazdy z nazwą własną), prawdziwe położenia 3D (1 jednostka = 1 parsek), kolor z indeksu barwy B–V, wielkość z jasności absolutnej
- obrót / zoom / przesuwanie (OrbitControls), dwuklik = przelot do gwiazdy, przełącznik skali logarytmicznej
- kliknięcie gwiazdy: panel z nazwą (PL/oryg.), oznaczeniem, odległością (lata św./pc), gwiazdozbiorem, jasnością, typem widmowym
- flagi: flaga kraju (271 flag SVG, nazwy po polsku) albo własna (tekst + kolor) + opis; edycja i usuwanie; etykieta widoczna przy każdym zoomie (CSS2D)
- zapis w localStorage, lista „Moje flagi”, eksport/import JSON
- wyszukiwarka (nazwy polskie i oryginalne, oznaczenia Bayera, HIP) z przelotem kamery

## Licencje
- Dane: HYG Database v4.1, © David Nash / astronexus, CC BY-SA 4.0 — https://github.com/astronexus/HYG-Database
  Plik data/stars.json to przycięty i przekształcony podzbiór (utwór zależny), udostępniany na tej samej licencji CC BY-SA 4.0.
- three.js r170 — MIT (lib/THREE-LICENSE.txt)
- flag-icons — MIT (lib/flags/LICENSE-flag-icons.txt)
