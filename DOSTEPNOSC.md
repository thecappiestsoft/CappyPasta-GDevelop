# Dostępność – CappyPasta-GDevelop

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, klawiatura sprawdzona skryptem, szerokość 320 px czyli powiększenie 400%, zwiększone odstępy tekstu, ograniczony ruch, czytanie kodu).
Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 146 → 0. Liczone łącznie na wszystkich sprawdzonych ekranach, po polsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Język strony jest oznaczony (3.1.1); kurs jest tylko po polsku
- [x] Link „Przejdź do treści”, `<main>`, nagłówek główny i tytuł strony z nazwą ekranu (1.3.1, 2.4.1, 2.4.2)
- [x] Po przerysowaniu ekranu fokus klawiatury zostaje na miejscu, a po zmianie ekranu przechodzi na treść (2.4.3)
- [x] Kontrast tekstu co najmniej 4,5 : 1 na sprawdzonych ekranach (1.4.3)
- [x] Szerokość 320 px (powiększenie 400%) i zwiększone odstępy tekstu bez przewijania strony w bok (1.4.10, 1.4.12)
- [x] Zdarzenia, warunki i akcje dodaje się i usuwa z klawiatury (2.1.1)
- [x] Brak skrótów jednoklawiszowych poza grą (2.1.4)
- [x] Zakładki przełącza się strzałkami, aktywna jest jednym przystankiem Tab (2.1.1, 4.1.2)
- [x] Wynik testu, komunikaty i nowa lekcja są ogłaszane (4.1.3)
- [x] „Ogranicz animacje” w Ustawieniach (2.2.2)

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.

## Znane ograniczenia

- Podgląd gry jest rysunkiem na płótnie. Czytnik dostaje komunikaty, wynik testu i stan, ale nie opis każdej klatki.
- Kroje pisma są pobierane z Google Fonts, tak jak wcześniej. Bez sieci działają kroje systemowe.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
