---
title: Rozwiązywanie problemów
order: 3
---

# Rozwiązywanie problemów

## Nie ma moich notatek {#my-notes-are-gone}

Najpierw sprawdź, czy tylko ich nie widać:

- Czy w wyszukiwarce coś jest wpisane albo wybrana jest etykieta?
- Czy to właściwy widok? Zajrzyj też do widoków **Archiwum** i **Kosz**.
- Czy to ta sama przeglądarka, ten sam profil i ten sam adres co wcześniej? Każde z nich ma własne notatki.

Jeśli dane strony zostały wyczyszczone, notatek nie da się odzyskać z Memo. Jeśli masz [kopię zapasową](/pl/guide/import-export#making-a-backup), zaimportuj ją.

## Nie pojawia się nowa wersja {#a-new-version-does-not-show-up}

Memo daje znać, gdy nowa wersja jest gotowa: naciśnij **Wczytaj** w komunikacie. Jeśli komunikatu nie ma, a na końcu ustawień wciąż jest stary numer wersji, zamknij wszystkie karty i okna Memo, a potem otwórz je ponownie. Samo odświeżenie strony nie wystarczy, a czyszczenie pamięci podręcznej nie pomaga.

::: danger Nie czyść danych strony
To usuwa Twoje notatki.
:::

## Notatek z komputera nie ma na telefonie {#notes-from-my-computer-are-not-on-my-phone}

Memo się nie synchronizuje. Notatki można [przenieść](/pl/guide/import-export#moving-to-another-device) za pomocą eksportu.

## Widzę „Nie zapisano” {#it-says-not-saved}

Przeglądarka nie mogła zapisać notatki, na przykład dlatego, że na urządzeniu skończyło się miejsce. Nie zamykaj jeszcze notatki: skopiuj tekst w bezpieczne miejsce, zwolnij trochę pamięci i naciśnij <kbd>Ctrl</kbd> + <kbd>S</kbd>, aby spróbować ponownie.

## Nie widać zdjęcia lub nagrania {#a-picture-or-recording-does-not-show}

- **Jest przycisk Przywróć dostęp do pliku.** Naciśnij go i zezwól na dostęp. Po ponownym uruchomieniu przeglądarka może zapytać znowu.
- **Memo mówi, że nie może odczytać pliku.** Oryginał został przeniesiony, usunięty lub ma inną nazwę. Przywróć go na miejsce albo dołącz ponownie.

Dlaczego tak jest, wyjaśniają [Pliki połączone i kopie](/pl/guide/media#linked-files-and-copies).

## Dyktowanie nie działa {#dictation-does-not-work}

- **„Ta przeglądarka nie rozpoznaje mowy”.** Przeglądarka w ogóle nie ma tej funkcji; jedną z nich jest Firefox na Androidzie. Wciąż możesz dyktować za pomocą urządzenia:
  - na telefonie lub tablecie dotknij notatki, a potem mikrofonu na klawiaturze
  - w Windows kliknij w notatce i naciśnij <kbd>Windows</kbd> + <kbd>H</kbd>

  Inna przeglądarka, na przykład Chrome, też może działać, ale nie ma notatek z tej. Jak je tam przenieść, opisują [Przenosiny na inne urządzenie](/pl/guide/import-export#moving-to-another-device).
- **„Usługa mowy Twojej przeglądarki jest nieosiągalna”.** Sprawdź połączenie. Jeśli używasz Microsoft Edge, problem leży najpewniej po jego stronie: w niektórych wersjach usługa mowy odmawia połączenia. Do dyktowania użyj Chrome lub Firefoksa.
- **Memo proponuje pobranie modelu języka.** Zgódź się, a od tej pory mowa będzie rozpoznawana na Twoim urządzeniu.
- **Odmówiono dostępu do mikrofonu.** Zezwól na niego w przeglądarce, zwykle ikoną obok adresu, i sprawdź ustawienia prywatności systemu.
- **Zapisuje bzdury.** Dyktowanie spodziewa się języka, na który ustawione jest Memo, a mówienie w innym je myli. Wybierz swój w panelu dyktowania albo jako **Język dyktowania** w [ustawieniach](/pl/guide/settings#language).

## Nagrywanie się nie zaczyna {#recording-does-not-start}

Memo mówi, co poszło nie tak: brak zgody, brak urządzenia albo urządzenie zajęte przez inny program. Zamknij wideorozmowy i inne aplikacje, które mogą używać kamery lub mikrofonu, a potem naciśnij **Spróbuj ponownie**.

Jeśli dostęp jest zablokowany, dotknij lub kliknij ikonę na początku paska adresu, zmień uprawnienie dla kamery lub mikrofonu i naciśnij **Spróbuj ponownie**. Aplikacja na ekranie głównym nie ma paska adresu: otwórz Memo w tej samej przeglądarce i zrób to tam. Jeśli przeglądarka nie pokazuje nic do zmiany, sprawdź, czy system pozwala jej używać kamery i mikrofonu.

## Pusty ekran przy wychodzeniu z aplikacji {#a-blank-screen-when-leaving-the-app}

Aplikacja dodana w Firefoksie na Androidzie przez **Dodaj aplikację do ekranu głównego** może po naciśnięciu **Wstecz** pokazać pusty ekran. Naciśnij **Wstecz** jeszcze raz. To [błąd Firefoksa](https://bugzilla.mozilla.org/show_bug.cgi?id=2079243){target="_blank" rel="noopener"}, naprawiony w wersji 164; nic nie ginie.

Dopóki jej nie masz, możesz użyć **Dodaj do ekranu głównego**, co otwiera Memo w przeglądarce, z paskiem adresu. Notatki są w obu przypadkach te same.

## Ikona Firefoksa pokazuje inne notatki {#the-firefox-icon-shows-other-notes}

Gdy Memo jest też zainstalowane z Chrome, Firefox może zapytać, czy otworzyć je w aplikacji. Zgoda otwiera aplikację z Chrome, która ma własne notatki. Wybierz pozostanie w Firefoksie albo wyłącz w jego ustawieniach **Otwieranie odnośników w aplikacjach**.

## Plik nie został zaimportowany {#a-file-was-not-imported}

Memo czyta Markdown, tekst, obrazy, dźwięk, wideo i pliki ZIP z taką zawartością. Dokumenty takie jak PDF czy Word nie są obsługiwane; skopiuj ich tekst do notatki.

## Memo nie przypomniało o terminie {#memo-did-not-remind-me}

- **Czy powiadomienia są włączone?** Zaznacz **Przypominaj mi o terminach** w [ustawieniach](/pl/guide/settings#reminders). Od razu pojawi się powiadomienie na dowód, że to działa.
- **Powiadomienie się wtedy nie pojawiło.** Sprawdź, czy system pozwala na powiadomienia z przeglądarki.
- **Memo było zamknięte lub uśpione.** Może Cię powiadomić tylko wtedy, gdy działa. Telefon może zatrzymać je w tle; to, co Cię ominęło, zobaczysz po ponownym otwarciu.

Jeśli czegoś nie wolno Ci przegapić, ustaw też budzik.

## Tekst w aplikacji jest błędny lub dziwny {#the-text-of-the-app-is-wrong-or-odd}

Większości tłumaczeń nie sprawdziły jeszcze osoby, dla których to język ojczysty. Zgłoś błąd na [GitHubie](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}: podaj język, tekst, który widzisz, i to, jak powinien brzmieć. Błędy w tej dokumentacji zgłaszaj tak samo. Język aplikacji zmienisz w każdej chwili w [ustawieniach](/pl/guide/settings#language).

## Coś innego {#something-else}

Opisz to na [GitHubie](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Podaj przeglądarkę i wersję Memo, która jest na samym końcu ustawień.
