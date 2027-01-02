---
title: Ustawienia
order: 9
---

# Ustawienia

Wybierz <span class="icon i-settings"></span> **Ustawienia** w prawym górnym rogu ekranu głównego. Zmiany obowiązują od razu. Przy większości ustawień zobaczysz podgląd. Aby znaleźć konkretną opcję, wpisz jej nazwę w polu **Filtruj**.

<div class="shots wide">
<figure>
<Image src="/screenshots/pl/guide/settings-light.png" dark="/screenshots/pl/guide/settings-dark.png" alt="Ustawienia z wyborem języka, motywu i koloru akcentu" />
</figure>
</div>

## Ekran główny {#main-screen}

| Ustawienie | Co można wybrać |
| --- | --- |
| **Język aplikacji** | Angielski, czeski, francuski, niemiecki, polski lub ukraiński; zobacz [niżej](#language) |
| **Język dyktowania** | **Taki sam jak język aplikacji** lub jeden z około pięćdziesięciu dostępnych języków |
| **Motyw** | **Jasny**, **Ciemny** albo **Systemowy** |
| **Kolor akcentu** | Osiem gotowych kolorów lub własny; Memo dopasowuje odcień, żeby tekst był czytelny |
| **Układ** | **Lista** albo **Siatka** |
| **Sortowanie** | **Ostatnio utworzone**, **Ostatnio zmienione**, **Najpierw ważne** albo **Najbliższy termin**. Przy jednakowych wartościach najnowsze notatki są na górze |
| **Widok domyślny** | Widok po otwarciu Memo |

### Język {#language}

Domyślnie Memo używa języka przeglądarki lub telefonu. Jeśli go nie obsługuje, używa angielskiego. Zmiana języka od razu wpływa na całą aplikację, w tym na zapis dat i kolejność etykiet. Memo nie tłumaczy treści notatek. U góry tej strony możesz wybrać polską lub angielską wersję dokumentacji.

Jeśli nie rozumiesz języka interfejsu, wybierz ikonę koła zębatego w prawym górnym rogu. Pierwsze ustawienie to język aplikacji. Nazwy języków na liście są zapisane w ich oryginalnym brzmieniu.

::: tip Błąd w tłumaczeniu?
[Zgłoś go na GitHubie](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Podaj język, obecny tekst i proponowaną poprawkę.
:::

## Wygląd notatek {#note-appearance}

| Ustawienie | Co można wybrać |
| --- | --- |
| **Czcionka** | **Bezszeryfowa**, **Szeryfowa** lub **Stałej szerokości** w całej aplikacji |
| **Rozmiar czcionki** | Od 12 do 40 pikseli dla tekstu notatek |
| **Liczba etykiet na karcie** | Liczba widocznych etykiet. Memo podaje liczbę pozostałych, np. „+2”. Wartość 0 ukrywa wszystkie etykiety |
| **Multimedia w notatkach**, **Multimedia na listach zadań** | Czy karty pokazują zdjęcia, filmy i nagrania |
| **Data i godzina** | Kilka sposobów zapisu dat, od „3 dni temu” po własny wzorzec |
| **Kolor notatki** | **Tylko znacznik**, **Karta z odcieniem koloru** albo **Karta wypełniona kolorem** |

::: details Własny wzorzec daty

Wybierz **Własny** i wpisz w polu **Wzorzec** wybrane elementy z tabeli. Przykłady dotyczą wtorku 5 stycznia 2027 roku o 9:30. Nazwy dni i miesięcy są w języku aplikacji.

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

Tutaj możesz dodawać, scalać i usuwać etykiety, zmieniać ich nazwy oraz edytować kolory notatek. Zobacz [Porządki w etykietach i kolorach](./organizing#managing-labels-and-colors).

## Wykonane zadania na listach {#completed-tasks-in-to-do-lists}

- **Kolejność wykonanych zadań**: zostaw zadania na miejscu lub przenieś je na koniec w kolejności z listy albo w kolejności wykonania.
- **Grupowanie wykonanych zadań**: zaznacz **Grupuj wykonane zadania na końcu**, aby umieścić zadania w zwiniętej sekcji na końcu listy.

Te ustawienia dotyczą edytora. Na kartach na ekranie głównym widać tylko liczbę wykonanych zadań.

W podglądzie zaznacz zadanie jako wykonane, aby sprawdzić efekt.

## Przypomnienia {#reminders}

Zaznacz **Przypominaj o terminach**, aby otrzymywać powiadomienia systemowe o terminach notatek i zadań na tym urządzeniu. W przeglądarce i PWA zezwól stronie na powiadomienia. W osobnej aplikacji na Androida przyznaj to uprawnienie aplikacji Memo.

Osobna aplikacja na Androida wyświetla powiadomienia także po zamknięciu. W przeglądarce i PWA Memo musi być otwarte. Jeśli telefon uśpi Memo w tle, zaległe powiadomienia zobaczysz po powrocie do aplikacji. Wybierz powiadomienie, aby otworzyć notatkę.

Opcja **Przy ustawianiu terminu informuj o wyłączonych powiadomieniach** steruje wyświetlaniem komunikatu przy dodawaniu terminu. Jeśli wybierzesz w komunikacie **Nie pytaj więcej**, Memo wyłączy tę opcję. Aby przywrócić komunikat, zaznacz ją ponownie.

## Kopia zapasowa {#backup}

Wybierz **Zapisz pełną kopię zapasową**, aby zapisać notatki, archiwum i ustawienia bez zawartości kosza. Możesz też wybrać **Zapisz zaszyfrowaną kopię** lub **Importuj pliki**. Zobacz [Import, eksport i udostępnianie](./import-export).

## Usuwanie {#deleting}

- **Używaj kosza** pozwala przywracać usunięte notatki. Opcja **Usuwaj od razu** pomija kosz.
- **Opróżniaj kosz automatycznie**: wybierz **Nigdy** lub podaj liczbę dni, po których Memo trwale usunie notatkę z kosza.
- **Opróżnij kosz** usuwa całą zawartość kosza. Liczba w nawiasie oznacza liczbę notatek.

Jeśli zmiana ustawienia spowoduje natychmiastowe usunięcie notatek, Memo wyświetli ich liczbę i poprosi o potwierdzenie. Po potwierdzeniu masz 10 sekund na wybranie **Cofnij**. Automatycznego opróżniania kosza w tle nie można cofnąć.

## Pomoc {#help}

Wybierz **Otwórz dokumentację**, aby wyświetlić te strony w nowej karcie. Dokumentacja wymaga połączenia z internetem.

Na końcu strony znajdziesz numer wersji Memo. Podaj go przy zgłaszaniu problemu. Wybierz **Licencje**, aby sprawdzić zasady korzystania z Memo, udostępniania aplikacji i jej modyfikowania. Znajdziesz tam też listę używanych bibliotek.
