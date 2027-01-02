---
title: Rozwiązywanie problemów
description: Co zrobić, gdy nie widać notatek, nie pojawia się nowa wersja albo nie działają przypomnienia, dyktowanie lub nagrania.
order: 3
---

# Rozwiązywanie problemów

## Nie widzę swoich notatek {#my-notes-are-gone}

Najpierw sprawdź filtry, widok i miejsce zapisu:

- Wyczyść pole wyszukiwania i wybierz **Wszystkie** pod wyszukiwarką.
- Wybierz widok **Notatki**. Sprawdź też **Archiwum** i **Kosz**.
- Otwórz Memo pod tym samym adresem, w tej samej przeglądarce i w tym samym profilu co wcześniej.
- Na komputerze i Androidzie aplikacja internetowa (PWA) zwykle korzysta z tych samych notatek co przeglądarka, z której ją zainstalowano. Osobna aplikacja na Androida ma własne notatki.
- Na iPhonie i iPadzie sprawdź zarówno Safari, jak i Memo na ekranie początkowym. Te wersje przechowują notatki oddzielnie.

Po wyczyszczeniu danych strony lub odinstalowaniu osobnej aplikacji na Androida Memo nie odzyska usuniętych danych. Jeśli masz [kopię zapasową](/pl/guide/import-export#making-a-backup), zaimportuj ją.

## Nie pojawia się nowa wersja {#a-new-version-does-not-show-up}

W przeglądarce i PWA Memo wyświetla komunikat, gdy aktualizacja jest gotowa. Wybierz **Wczytaj**. Aby zaktualizować osobną aplikację na Androida, zainstaluj nową wersję bez odinstalowywania poprzedniej.

Jeśli nie widzisz komunikatu w przeglądarce lub PWA, sprawdź numer wersji na końcu ustawień. Jeśli nadal widnieje tam poprzedni numer, zamknij wszystkie karty i okna Memo, a potem ponownie otwórz Memo. Samo odświeżenie strony może nie wystarczyć.

::: danger Nie czyść danych strony
Wyczyszczenie danych strony usuwa także zapisane w niej notatki.
:::

## Notatek z komputera nie ma na telefonie {#notes-from-my-computer-are-not-on-my-phone}

Memo nie synchronizuje notatek między urządzeniami. Możesz je [przenieść](/pl/guide/import-export#moving-to-another-device) za pomocą kopii zapasowej.

## Widzę „Nie zapisano” {#it-says-not-saved}

Nie zamykaj notatki. Najpierw skopiuj tekst w bezpieczne miejsce. Jedną z przyczyn błędu zapisu może być brak wolnego miejsca na urządzeniu. Sprawdź dostępne miejsce i w razie potrzeby usuń zbędne pliki. Naciśnij <kbd>Ctrl</kbd> + <kbd>S</kbd>, aby ponowić zapis.

## Nie widać zdjęcia lub nagrania {#a-photo-or-recording-is-missing}

- Jeśli widzisz przycisk **Przywróć dostęp do pliku**, wybierz go i zezwól na odczyt. Po ponownym uruchomieniu przeglądarka może znów poprosić o zgodę.
- Jeśli Memo nie może odczytać pliku, sprawdź, czy oryginał nadal ma tę samą nazwę i jest w tym samym folderze. Przywróć poprzednią nazwę i lokalizację albo dołącz plik ponownie.

Zobacz [Pliki połączone i kopie](/pl/guide/media#linked-files-and-copies).

## Dyktowanie nie działa {#dictation-does-not-work}

- **„Ta przeglądarka nie rozpoznaje mowy”.** Jeśli przeglądarka nie obsługuje dyktowania, tak jak Firefox na Androidzie, użyj funkcji systemowej:
  - na telefonie lub tablecie dotknij notatki, a potem mikrofonu na klawiaturze
  - w systemie Windows ustaw kursor w notatce i naciśnij <kbd>Windows</kbd> + <kbd>H</kbd>

  Możesz też wypróbować inną przeglądarkę, np. Chrome. Aby mieć w niej dostęp do swoich notatek, [przenieś je za pomocą kopii zapasowej](/pl/guide/import-export#moving-to-another-device).
- **„Usługa mowy Twojej przeglądarki jest nieosiągalna”.** Sprawdź połączenie z internetem. W niektórych wersjach Microsoft Edge połączenie z usługą może się nie udać. Spróbuj ponownie później lub użyj innej przeglądarki obsługującej dyktowanie.
- **Memo proponuje pobranie modelu języka.** Wybierz **Pobierz**, aby korzystać z rozpoznawania mowy na urządzeniu.
- **„Odmówiono dostępu do mikrofonu”.** Sprawdź uprawnienia opisane w sekcji [Nagrywanie się nie zaczyna](#recording-does-not-start).
- **Usługa mowy nie ma dostępu do mikrofonu.** Na Androidzie usługa rozpoznawania mowy potrzebuje osobnego uprawnienia, nawet jeśli nagrywanie działa. W ustawieniach telefonu otwórz listę aplikacji i wybierz **Rozpoznawanie i synteza mowy od Google** (na Androidzie 11 i starszych wersjach **Google**). Zezwól tej aplikacji na dostęp do mikrofonu.
- **Rozpoznany tekst jest nieprawidłowy.** Sprawdź, czy wybrany język odpowiada temu, w którym mówisz. Zmień język w panelu dyktowania lub w polu **Język dyktowania** w [ustawieniach](/pl/guide/settings#language).

## Nagrywanie się nie zaczyna {#recording-does-not-start}

Sprawdź komunikat w Memo. Jeśli brakuje kamery lub mikrofonu, sprawdź połączenie z urządzeniem. Jeśli korzysta z niego inna aplikacja, zamknij ją i wybierz **Spróbuj ponownie**.

Jeśli dostęp jest zablokowany, sprawdź uprawnienia do mikrofonu lub kamery:

- **W przeglądarce** wybierz ikonę na początku paska adresu i zezwól stronie Memo na dostęp. W ustawieniach systemu sprawdź też uprawnienia samej przeglądarki.
- **W aplikacji zainstalowanej z przeglądarki (PWA)** sprawdź uprawnienia aplikacji. Jeśli nie ma paska adresu, na komputerze lub Androidzie otwórz Memo w przeglądarce użytej do instalacji i sprawdź uprawnienia strony.
- **W osobnej aplikacji na Androida** otwórz listę aplikacji w ustawieniach telefonu, wybierz Memo i przyznaj potrzebne uprawnienia bezpośrednio aplikacji.

Wróć do Memo i wybierz **Spróbuj ponownie**.

## Pusty ekran przy wychodzeniu z aplikacji {#i-see-a-blank-screen-when-leaving-the-app}

Jeśli w Firefoksie na Androidzie użyjesz opcji **Dodaj aplikację do ekranu głównego**, po wybraniu **Wstecz** może pojawić się pusty ekran. Wybierz **Wstecz** ponownie. Ten [błąd Firefoksa](https://bugzilla.mozilla.org/show_bug.cgi?id=2079243){target="_blank" rel="noopener"} nie powoduje utraty notatek. Poprawkę wprowadzono w wersji 164.

W starszych wersjach możesz wybrać **Dodaj do ekranu głównego**. Ten skrót otwiera Memo w przeglądarce z paskiem adresu. Obie opcje zapewniają dostęp do tych samych notatek.

## Ikona Firefoksa pokazuje inne notatki {#the-firefox-shortcut-opens-different-notes}

Gdy Memo jest też zainstalowane z Chrome, Firefox może zapytać, czy otworzyć je w aplikacji. Jeśli się zgodzisz, zobaczysz notatki z Chrome zamiast tych z Firefoksa. Aby otworzyć notatki z Firefoksa, pozostań w przeglądarce lub wyłącz w jej ustawieniach **Otwieranie odnośników w aplikacjach**.

## Plik nie został zaimportowany {#a-file-was-not-imported}

Memo obsługuje pliki Markdown, zwykły tekst, obrazy, dźwięk, wideo i archiwa ZIP z taką zawartością. Do importu zaszyfrowanej kopii `.memo` potrzebujesz odpowiedniej karty-klucza. Memo nie obsługuje dokumentów PDF ani plików programu Word. Możesz skopiować ich tekst do notatki.

## Memo nie przypomniało o terminie {#memo-did-not-remind-me}

- **Ustawienia Memo.** Zaznacz **Przypominaj o terminach** w [ustawieniach](/pl/guide/settings#reminders). Po włączeniu tej opcji powinno pojawić się powiadomienie **Powiadomienia są włączone**.
- **Uprawnienia.** W przeglądarce i PWA zezwól na powiadomienia ze strony Memo. Sprawdź też, czy system pozwala na powiadomienia z przeglądarki lub PWA. W osobnej aplikacji na Androida zezwól na powiadomienia z Memo w ustawieniach telefonu.
- **Zamknięcie lub uśpienie Memo.** W przeglądarce i PWA powiadomienia działają tylko wtedy, gdy Memo jest otwarte. Jeśli telefon uśpi Memo w tle, zaległe powiadomienia zobaczysz po powrocie do aplikacji.
- **Wymuszenie zatrzymania aplikacji na Androida.** Osobna aplikacja działa także po zwykłym zamknięciu. Jeśli jednak wymusisz jej zatrzymanie w ustawieniach telefonu, otwórz Memo ponownie, aby przywrócić przypomnienia.

## Błąd lub niejasny tekst w aplikacji {#i-found-a-translation-error}

Zgłoś błąd na [GitHubie](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Podaj język, obecny tekst i proponowaną poprawkę. Tak samo możesz zgłosić błąd w dokumentacji. Język aplikacji zmienisz w [ustawieniach](/pl/guide/settings#language).

## Inne problemy {#something-else}

Opisz problem na [GitHubie](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Podaj nazwę przeglądarki lub zaznacz, że używasz osobnej aplikacji na Androida. Dodaj numer wersji Memo z końca strony ustawień.
