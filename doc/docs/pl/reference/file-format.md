---
title: Format plików
order: 3
---

# Format plików

Do używania Memo ta strona nie jest potrzebna. Jest dla ciekawych i dla tych, którzy chcą otwierać wyeksportowane notatki w innych programach albo przygotować pliki do importu.

## Notatka {#a-note}

Wyeksportowana notatka to plik Markdown. Tytuł jest pierwszym nagłówkiem, a to, czego Markdown nie potrafi zapisać, jest w bloku na początku, zwanym front matter:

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
| `labels` | Etykiety; `tags` z innych aplikacji też są odczytywane |
| `color` | Odcień koloru; starsze pliki, z nazwą w tym miejscu i `colorValue`, też są odczytywane |
| `important` | Notatka ma gwiazdkę |
| `remind` | Termin, w czasie lokalnym |
| `type` | `note` (notatka) lub `todo` (lista zadań) |
| `id`, `updated` | Po nich Memo poznaje notatkę, którą już ma |
| `created` | Kiedy notatka powstała |
| `archived` | Notatka była w archiwum |
| `media` | Rodzaje dołączonych plików, gdy nie mówią o nich nazwy |

Przy imporcie żaden z nich nie jest wymagany. Wpisy, których Memo nie zna, zostają w notatce jako blok kodu, więc nic nie ginie.

## Lista zadań {#a-todo-list}

Najpierw są zdjęcia i nagrania, potem zadania:

```md
- [ ] ★ Złożyć wniosek [remind:2027-01-15 09:30]
  - [ ] Wydrukować go
- [x] Znaleźć stary paszport [done:2027-01-10 18:05:12.000]
```

- `★` na początku oznacza ważne zadanie
- `[remind:…]` to termin
- `[done:…]` to chwila wykonania zadania
- dwie spacje na początku wiersza robią podzadanie

Plik z nagłówkiem, pod którym są same zadania, jest importowany jako lista zadań bez pytania.

## Plik ZIP {#the-zip-file}

Jeden plik `.md` na każdą notatkę i folder `media` z załącznikami.
