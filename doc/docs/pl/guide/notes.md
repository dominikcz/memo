---
title: Notatki
order: 2
---

# Notatki

Notatka może być czymkolwiek: myślą, przepisem, zapisem spotkania. To, co widzisz podczas pisania, jest tym, co dostajesz.

<div class="shots wide">
<figure>
<Image src="/screenshots/pl/guide/note-light.png" dark="/screenshots/pl/guide/note-dark.png" alt="Przepis z tabelą, listą numerowaną i dwoma zadaniami" />
</figure>
</div>

## Formatowanie {#formatting}

Zaznacz tekst i naciśnij przycisk albo najpierw naciśnij, a potem pisz. Przyciski, które nie mają sensu w miejscu kursora, są wyszarzone, ale nigdy nie zmieniają położenia.

| Przycisk | Co robi |
| --- | --- |
| <span class="icon i-bold"></span> <span class="icon i-italic"></span> | Pogrubienie i kursywa |
| <span class="icon i-heading-1"></span> <span class="icon i-heading-2"></span> | Duży i mniejszy nagłówek |
| <span class="icon i-list"></span> <span class="icon i-list-ordered"></span> <span class="icon i-list-todo"></span> | Lista punktowana, numerowana i lista zadań |
| <span class="icon i-indent-decrease"></span> <span class="icon i-indent-increase"></span> | Zmniejsza lub zwiększa wcięcie punktu listy |
| <span class="icon i-undo-2"></span> <span class="icon i-redo-2"></span> | Cofa i ponawia |

## Formatowanie w trakcie pisania {#formatting-as-you-type}

Jeśli znasz trochę Markdown, nie musisz odrywać rąk od klawiatury. Wpisz na początku wiersza:

| Wpisz | Aby uzyskać |
| --- | --- |
| `#` i spację | Nagłówek; `##` daje mniejszy |
| `-` i spację | Listę punktowaną |
| `1.` i spację | Listę numerowaną |
| `[ ]` i spację | Zadanie z polem do odhaczenia |
| `>` i spację | Cytat |
| Trzy grawisy i <kbd>Enter</kbd> | Blok kodu |

Są też [skróty klawiszowe](/pl/reference/shortcuts).

## Tabele {#tables}

Naciśnij <span class="icon i-table"></span> **Wstaw tabelę**, aby dostać małą tabelę z wierszem nagłówka. Gdy kursor jest w środku, ożywają przyciski obok:

| Przycisk | Co robi |
| --- | --- |
| <span class="icon i-between-horizontal-end"></span> <span class="icon i-table-rows-split"></span> | Dodaje wiersz, usuwa bieżący wiersz |
| <span class="icon i-between-vertical-end"></span> <span class="icon i-table-columns-split"></span> | Dodaje kolumnę, usuwa bieżącą kolumnę |
| <span class="icon i-grid-2x2-x"></span> | Usuwa całą tabelę |

## Zadania w notatce {#tasks-inside-a-note}

Notatka może mieć kilka zadań między akapitami. Ustaw kursor w jednym z nich i użyj <span class="icon i-star"></span> **Ważne zadanie** albo <span class="icon i-bell"></span> **Termin zadania**, tak samo jak na liście.

Gdy zadań zrobi się więcej niż tekstu, zamień notatkę w listę.

## Zamiana notatki w listę i z powrotem {#turning-a-note-into-a-list-and-back}

Wybierz **Lista zadań** nad tytułem. Każdy akapit, nagłówek, punkt listy, wiersz tabeli i linia kodu staje się zadaniem. Formatowanie znika, a zdjęcia i nagrania przechodzą nad listę.

Wybierz **Notatka**, aby zrobić to samo w drugą stronę: zadania staną się zwykłymi punktami.

::: tip Można śmiało próbować
**Cofnij zmianę**, obok wyboru rodzaju, przywraca notatkę dokładnie taką, jaka była, razem z formatowaniem, nawet jeśli coś już na liście zmieniono. Gdyby przez to przepadło coś napisanego później, Memo najpierw zapyta. Przełączenie z powrotem bez żadnych zmian działa tak samo. Można to zrobić do wyjścia z edytora.
:::
