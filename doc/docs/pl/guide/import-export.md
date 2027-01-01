---
title: Import, eksport i udostępnianie
order: 7
---

# Import, eksport i udostępnianie

Pod spodem Twoje notatki to zwykły Markdown, format, który czyta wiele innych aplikacji. Możesz je zabrać z Memo, kiedy tylko chcesz.

## Kopia zapasowa {#making-a-backup}

Memo trzyma notatki w jednej przeglądarce albo w aplikacji i nigdzie indziej, więc warto robić to co jakiś czas.

<Steps>

1. **Otwórz ustawienia**
   Naciśnij <span class="icon i-settings"></span> i znajdź **Kopia zapasowa**.

2. **Zapisz kopię całościową**
   Dostaniesz jeden plik ZIP. Trzymaj go gdzieś poza tym urządzeniem.

</Steps>

W kopii są notatki z etykietami, kolorami, terminami i załącznikami, razem z archiwum, oraz Twoje ustawienia. Usuniętych notatek w niej nie ma. Jeśli któregoś załącznika nie udało się odczytać, Memo powie, którego brakuje. W ustawieniach widać, kiedy powstała ostatnia kopia.

## Eksport notatek {#exporting-notes}

Aby zabrać jedną notatkę, otwórz ją i wybierz **Eksportuj** w menu <span class="icon i-ellipsis-vertical"></span> u góry. Notatka bez załączników staje się jednym plikiem `.md`. Z załącznikami dostaniesz ZIP, w którym są też pliki. Aby wyeksportować kilka, [zaznacz je](./organizing#several-notes-at-once) i wybierz **Eksportuj** w menu <span class="icon i-ellipsis-vertical"></span> **Więcej czynności**.

## Import {#importing}

Naciśnij <span class="icon i-file-up"></span> **Importuj pliki** w sekcji **Kopia zapasowa** w ustawieniach i wybierz jeden lub więcej plików. Dopóki nie masz notatek, tę samą możliwość daje ekran główny.

| Plik | Czym się stanie |
| --- | --- |
| Kopia zapasowa albo ZIP lub `.md` wyeksportowany z Memo | Notatki wracają takie, jakie były |
| Inne pliki Markdown i tekstowe | Notatka albo lista zadań; Memo pyta, gdy nie ma pewności |
| Obrazy, dźwięk i wideo | Notatka z dołączonym plikiem |

Przy kopii zapasowej Memo pyta, czy przywrócić też ustawienia. Kolory i etykiety, których już używasz, zostają i nic nie jest usuwane.

<div class="shots">
<figure>
<Image src="/screenshots/pl/guide/import-light.png" dark="/screenshots/pl/guide/import-dark.png" alt="Memo pyta, czy każdy plik ma stać się notatką, czy listą" />
<figcaption>Decydujesz o każdym pliku z osobna albo o wszystkich naraz</figcaption>
</figure>
</div>

Jeśli wybierzesz plik Markdown razem z obrazami, których używa, Memo wstawi je na miejsce.

### Ten sam import po raz drugi {#importing-the-same-thing-twice}

Nic nie zostanie nadpisane:

- notatka, którą już masz, jest pomijana
- notatka, która jest w koszu, wraca z niego
- jeśli notatka zmieniła się od czasu eksportu, zaimportowana wersja pojawi się obok, z dopiskiem „(kopia)” w tytule

## Przenosiny na inne urządzenie {#moving-to-another-device}

Zrób kopię na starym urządzeniu, wyślij plik ZIP na nowe i tam go zaimportuj. To kopia, a nie połączenie: późniejsze zmiany na jednym urządzeniu nie trafią na drugie.

Tak samo zmienisz przeglądarkę albo przejdziesz z przeglądarki na aplikację na Androida w tym samym telefonie.

## Udostępnianie {#sharing}

**Udostępnij** jest w menu <span class="icon i-ellipsis-vertical"></span> otwartej notatki, a dla zaznaczonych w **Więcej czynności**. Na telefonie otwiera zwykłe menu udostępniania, więc notatkę można wysłać wiadomością lub e-mailem. Gdzie takiego menu nie ma, Memo kopiuje tekst do schowka. Tekst jest w formacie Markdown, który rozumie wiele aplikacji.

Załączniki są dołączane, jeśli system potrafi je przyjąć. Jeśli nie, Memo proponuje przycisk **Pobierz pliki**, żeby można było dołączyć je do wiadomości samodzielnie.

**Kopiuj sformatowane** umieszcza w schowku sformatowany tekst do wklejenia w e-mailu lub dokumencie: nagłówki, listy, tabele i pola zadań. Gdzie formatowanie nie jest przyjmowane, na przykład w komunikatorach lub Notatniku, dostaniesz czytelny zwykły tekst bez znaczników Markdown. Zdjęcia i nagrania są w nim tylko wymienione z nazwy; same pliki daje **Pobierz pliki**.
