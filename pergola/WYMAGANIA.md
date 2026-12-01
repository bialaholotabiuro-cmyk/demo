# Skrót wymagań — konfigurator 3D wiaty/pergoli

Źródło: [ogłoszenie Useme 147971](https://useme.com/pl/jobs/konfigurator-3d-produktow-na-strone-www-tylko-oferty-z-dzialajacym-demem,147971/) (Nerv), odczytane 1 grudnia 2026.

## Zlecenie (to, czego chce klient)

- Interaktywny konfigurator 3D na stronę www: model wiaty/pergoli.
- Suwaki podstawowych wymiarów: szerokość, długość, wysokość, kąt dachu, kolor poszycia z palety RAL.
- Na bieżąco liczona orientacyjna cena.
- Przycisk „Generuj specyfikację”: prosty PDF z rzutami bryły i podsumowaniem parametrów.
- Formularz zapytania do biura handlowego.
- Lekkie rozwiązanie (Three.js / WebGL), szybkie ładowanie, płynna praca na smartfonach (obrót palcem, ok. 60 FPS, bez ciężkich silników gier).

## Zasady oferty (nie część dema)

- Pierwsza linijka dokładnie: `[WEKTOR-3D]` oraz stack (np. czysty Three.js).
- Dokładnie jeden bezpośredni link do działającego projektu 3D/WebGL do poklikania na telefonie.
- W ofercie: orientacyjne widełki cenowe i realny czas działającego prototypu.
- Budżet: do negocjacji. Praca zdalna. Ogłoszenie z 26.11.2026, ważne do 26.12.2026.

## Zakres tego dema

Statyczna strona (bez CDN i bez backendu), gotowa do wrzucenia na GitHub Pages albo Netlify.

- Parametryczny model z prostych brył: słupy, stopy, belki, lamele albo dach.
- Suwaki: szerokość, głębokość (długość), wysokość, kąt dachu/lameli.
- Kolory RAL: 7016, 9005, 9016, 8017.
- Rodzaj dachu: lamele, dach pełny (blacha), poliwęglan.
- OrbitControls: obrót i zoom myszką oraz palcem.
- Cena na żywo z cennika wyraźnie oznaczonego jako przykładowy; baner „Demo — przykładowe ceny”.
- PDF (jsPDF, font Liberation Sans z polskimi znakami): parametry, cena przykładowa, rzuty przód / bok / góra.
- Formularz zapytania nic nie wysyła: walidacja i komunikat, że to demo.
- Mobile-first, ograniczony `pixelRatio`, lekka geometria, teksty po polsku.
