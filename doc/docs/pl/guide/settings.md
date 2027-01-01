---
title: Ustawienia
order: 9
---

# Ustawienia

Naciśnij <span class="icon i-settings"></span> **Ustawienia** w prawym górnym rogu ekranu głównego. Zmiany działają od razu, a większość ustawień pokazuje podgląd tego, co robi. Jeśli wiesz, czego szukasz, wpisz to w pole **Filtruj**.

<div class="shots wide">
<figure>
<Image src="/screenshots/pl/guide/settings-light.png" dark="/screenshots/pl/guide/settings-dark.png" alt="Ustawienia z wyborem języka, motywu i koloru akcentu" />
</figure>
</div>

## Ekran główny {#main-screen}

| Ustawienie | Co można wybrać |
| --- | --- |
| **Język aplikacji** | Angielski, czeski, francuski, niemiecki, polski lub ukraiński; zobacz [niżej](#language) |
| **Język dyktowania** | Ten, w którym mówisz podczas dyktowania: taki sam jak aplikacji albo jeden z około pięćdziesięciu |
| **Motyw** | Jasny, ciemny albo taki jak na urządzeniu |
| **Kolor akcentu** | Osiem gotowych kolorów lub własny; Memo dopasowuje odcień, żeby tekst był czytelny |
| **Układ** | Jedna kolumna albo siatka |
| **Sortowanie** | Ostatnio utworzone, ostatnio zmienione, najpierw ważne albo najbliższy termin; równorzędne notatki są od najnowszych |
| **Widok domyślny** | Co widać po otwarciu Memo |

### Język {#language}

Memo zaczyna w języku przeglądarki, a gdy go nie zna, po angielsku. Zmianę widać od razu i dotyczy ona całej aplikacji, razem z datami i kolejnością etykiet. Notatki zostają takie, jak je napisano. Ta dokumentacja jest po polsku i po angielsku; język zmienisz u góry strony.

Jeśli trafisz na język, którego nie rozumiesz, otwórz ustawienia kołem zębatym w prawym górnym rogu: język jest pierwszym ustawieniem, a każdy z nich ma na liście własną nazwę.

::: tip Błąd w tłumaczeniu?
[Zgłoś go na GitHubie](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}: podaj język, tekst, który widzisz, i to, jak powinien brzmieć. Większości tłumaczeń nie sprawdziły jeszcze osoby, dla których to język ojczysty, więc każde zgłoszenie pomaga.
:::

## Wygląd notatek {#note-appearance}

| Ustawienie | Co można wybrać |
| --- | --- |
| **Czcionka** | Bezszeryfowa, szeryfowa lub stałej szerokości, w całej aplikacji |
| **Rozmiar czcionki** | Od 12 do 40 pikseli, dla tekstu notatek |
| **Liczba etykiet na karcie** | Ile pokazać, zanim reszta zmieni się w „+2” |
| **Multimedia w notatkach**, **Multimedia na listach zadań** | Czy karty pokazują zdjęcia, filmy i nagrania |
| **Data i godzina** | Kilka sposobów zapisu dat, od „3 dni temu” po własny wzorzec |
| **Kolor notatki** | Mały znacznik, karta z odcieniem albo wypełniona kolorem |

::: details Własny wzorzec daty

Wybierz **Własny** i złóż wzorzec z tych elementów. Przykładem jest wtorek, 5 stycznia 2027, godzina 9:30. Nazwy dni i miesięcy są w języku aplikacji.

| Element | Wynik |
| --- | --- |
| `d`, `dd` | 5, 05 |
| `ddd`, `dddd` | wt., wtorek |
| `M`, `MM`, `MMM`, `MMMM` | 1, 01, sty, stycznia |
| `yy`, `yyyy` | 27, 2027 |
| `H`, `HH`, `mm` | 9, 09, 30 |
| `'tekst'` | Sam tekst |

Zatem `dddd, d MMMM 'o' H:mm` daje „wtorek, 5 stycznia o 9:30”. Bez dnia we wzorcu miesiąc jest w mianowniku: `MMMM yyyy` to „styczeń 2027”.

:::

## Etykiety i kolory {#labels-and-colors}

Dodawanie, zmiana nazw, scalanie i usuwanie etykiet oraz edycja kolorów notatek. Zobacz [Porządki w etykietach i kolorach](./organizing#tidying-up-labels-and-colors).

## Wykonane zadania na listach {#done-tasks-in-todo-lists}

- **Kolejność wykonanych zadań:** zostają na miejscu, idą na koniec w kolejności listy albo na koniec w kolejności wykonania.
- **Grupowanie wykonanych zadań:** chowa je do zwiniętej listy na końcu, którą otwierasz, gdy chcesz spojrzeć wstecz.

Dotyczy to edytora; karty na ekranie głównym podają tylko liczbę wykonanych.

Podgląd to działająca lista. Odhacz coś i zobacz, co się stanie.

## Przypomnienia {#reminders}

**Przypominaj mi o terminach** pokazuje powiadomienie systemowe, gdy nadejdzie termin notatki lub zadania. Przeglądarka lub telefon najpierw pyta o zgodę. Powiadomienia są wyłączone, dopóki nie zaznaczysz tego pola, i dotyczą tylko tego urządzenia.

Aplikacja na Androida robi to także wtedy, gdy jest zamknięta. Wersja web tylko wtedy, gdy działa, a telefon może uśpić ją w tle; to, co Cię ominęło, zobaczysz po ponownym otwarciu Memo. Dotknij powiadomienia, aby otworzyć notatkę.

Dopóki powiadomienia są wyłączone, pole **Gdy ustawiam termin, informuj mnie, że powiadomienia są wyłączone** decyduje, czy Memo o tym wspomina. **Nie pytaj więcej** w tym komunikacie odznacza pole; zaznacz je, aby komunikat wrócił.

## Kopia zapasowa {#backup}

Zapisz wszystko w jednym pliku, także zaszyfrowanym, albo zaimportuj pliki. Zobacz [Import, eksport i udostępnianie](./import-export).

## Usuwanie {#deleting}

- **Używaj kosza** albo **Usuwaj od razu:** czy usunięte notatki można przywrócić.
- **Opróżniaj kosz automatycznie:** nigdy albo po podanej liczbie dni.
- **Opróżnij kosz:** usuwa wszystko, co w nim jest.

Jeśli zmiana od razu usunęłaby notatki, Memo mówi, ile ich jest, i najpierw pyta. Jak każde usunięcie, można to cofnąć przez dziesięć sekund.

## Pomoc {#help}

**Otwórz dokumentację** prowadzi do tych stron, w nowej karcie. W odróżnieniu od notatek nie są one dostępne bez internetu.

Numer na samym końcu to wersja Memo. Przydaje się przy zgłaszaniu problemu. **Licencje** obok pokazują, na jakich warunkach można używać Memo, udostępniać je i zmieniać, oraz z jakich bibliotek korzysta.
