---
title: Format plików
order: 3
---

# Format plików

Ten opis pomoże Ci otworzyć wyeksportowane notatki w innych programach lub przygotować pliki do importu w Memo.

## Notatka {#a-note}

Memo eksportuje notatkę do pliku Markdown. Pierwszy nagłówek zawiera tytuł. Na początku pliku, przed tytułem, znajduje się blok metadanych (front matter):

```md
---
labels: ["Podróże","Rodzina"]
color: "#30a46c"
important: true
remind: "2027-01-15 09:30"
type: note
id: "5f0c8a52-7d0e-4c55-9d0b-0a7f5b8f3e11"
created: 2027-01-10T17:00:00.000Z
updated: 2027-01-11T08:30:00.000Z
---

# Weekend nad jeziorem

![Jezioro](media/jezioro.png)

Domek jest zarezerwowany od **piątku**.
```

| Wpis | Znaczenie |
| --- | --- |
| `labels` | Etykiety. Memo odczytuje też pole `tags` z innych aplikacji |
| `color` | Kolor notatki. Memo odczytuje też starsze pliki z nazwą koloru w tym polu i wartością w `colorValue` |
| `important` | Notatka ma gwiazdkę |
| `remind` | Termin w czasie lokalnym |
| `type` | `note` (notatka) lub `todo` (lista zadań) |
| `id`, `updated` | Identyfikator i czas ostatniej zmiany. Memo używa tych pól do rozpoznawania istniejących notatek |
| `created` | Data i godzina utworzenia notatki |
| `archived` | Notatka była w archiwum |
| `media` | Rodzaje załączników, jeśli nie wynikają z nazw plików |

Przy imporcie wszystkie pola są opcjonalne. Memo zachowuje nierozpoznane wpisy w notatce jako blok kodu.

## Lista zadań {#a-to-do-list}

W pliku listy zadań zdjęcia i nagrania poprzedzają zadania:

```md
- [ ] ★ Złożyć wniosek [remind:2027-01-15 09:30]
  - [ ] Wydrukować go
- [x] Znaleźć stary paszport [done:2027-01-10 18:05:12.000]
```

- `★` na początku oznacza ważne zadanie
- `[remind:…]` to termin
- `[done:…]` to data i godzina wykonania zadania
- dwie spacje na początku wiersza oznaczają podzadanie

Jeśli pod nagłówkiem są tylko zadania, Memo automatycznie importuje plik jako listę zadań.

## Plik ZIP {#the-zip-file}

Archiwum ZIP zawiera osobny plik `.md` dla każdej notatki oraz folder `media` z załącznikami.
