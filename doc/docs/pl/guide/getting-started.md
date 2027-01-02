---
title: Pierwsze kroki
order: 1
---

# Pierwsze kroki

Memo działa w przeglądarce, a na Androidzie także jako osobna aplikacja. Nie musisz zakładać konta.

## Pierwsze uruchomienie {#setting-up-memo}

Przy pierwszym uruchomieniu wybierz język, kolor akcentu i układ ekranu głównego.

<div class="shots">
<figure>
<Image src="/screenshots/pl/guide/welcome-light.png" dark="/screenshots/pl/guide/welcome-dark.png" alt="Ekran powitalny z wyborem języka, koloru akcentu i układu" />
<figcaption>Po ustawieniu tych opcji wybierz Zaczynamy</figcaption>
</figure>
<figure>
<Image src="/screenshots/pl/guide/phone-light.png" dark="/screenshots/pl/guide/phone-dark.png" alt="Ekran główny na telefonie" />
<figcaption>Ekran główny z przykładowymi notatkami</figcaption>
</figure>
</div>

- **Język aplikacji** domyślnie odpowiada językowi przeglądarki lub telefonu, jeśli Memo go obsługuje.
- **Kolor akcentu** pojawia się na przyciskach, linkach i zaznaczeniach.
- **Układ** to jedna kolumna (**Lista**) albo karty obok siebie (**Siatka**).

Każdą z tych opcji możesz później zmienić w [ustawieniach](./settings).

## Pierwsza notatka {#your-first-note}

<Steps>

1. **Wybierz przycisk z plusem**
   Jest w prawym dolnym rogu ekranu głównego.

2. **Wpisz tytuł lub treść**
   Możesz też wypełnić oba pola.

3. **Wróć**
   Wybierz strzałkę u góry. Na ekranie głównym zobaczysz zapisaną notatkę.

</Steps>

Memo automatycznie zapisuje zmiany chwilę po tym, jak przestaniesz pisać. U góry pojawi się komunikat **Zapisano**.

::: tip Pusta notatka
Jeśli wrócisz na ekran główny bez wpisywania tytułu ani dodawania treści, Memo nie zachowa pustej notatki.
:::

## Pierwsza lista {#your-first-list}

Wybierz ponownie przycisk z plusem, a następnie **Lista zadań** nad tytułem. Wpisz zadanie, naciśnij <kbd>Enter</kbd> i wpisz następne. Więcej informacji znajdziesz w rozdziale [Listy zadań](./todo-lists).

Możesz zmienić rodzaj notatki w dowolnej chwili. Obie opcje, **Notatka** i **Lista zadań**, zachowują tekst, ale zmieniają jego formatowanie.

## Którą wersję wybrać {#which-version-to-choose}

Wersje Memo różnią się miejscem zapisu notatek i sposobem wyświetlania przypomnień.

| | W przeglądarce | Po instalacji z przeglądarki (PWA) | Osobna aplikacja na Androida |
| --- | --- | --- | --- |
| Wymagania | Nowoczesna przeglądarka | Komputer, telefon z Androidem, iPhone lub iPad | Android 8 lub nowszy |
| Miejsce zapisu | Pamięć przeglądarki | Zwykle pamięć tej samej przeglądarki, na iPhonie i iPadzie osobna pamięć | Własna pamięć aplikacji |
| Przypomnienia | Tylko gdy Memo działa | Tylko gdy Memo działa | Także gdy Memo jest zamknięte |
| Bez internetu | Po pierwszej wizycie | Po pierwszej wizycie | Zawsze |

- **W przeglądarce** możesz wypróbować Memo bez instalacji. Sprawdź, [co może usunąć Twoje notatki](./privacy#what-can-delete-your-notes).
- **Po instalacji z przeglądarki** możesz uruchamiać Memo z własnej ikony.
- **Osobna aplikacja na Androida** przypomina o terminach także po zamknięciu. Nie jest jeszcze dostępna w sklepach z aplikacjami. Pobierz plik `.apk` z [najnowszego wydania](https://github.com/dominikcz/memo/releases/latest){target="_blank" rel="noopener"} i otwórz go na telefonie. Jeśli Android poprosi o zgodę na instalację spoza sklepu, zezwól na nią. Aby zachować notatki, instaluj aktualizacje bez odinstalowywania poprzedniej wersji.

Na komputerze i Androidzie PWA zwykle korzysta z tych samych notatek co przeglądarka, z której ją zainstalowano. Osobna aplikacja na Androida nie ma do nich dostępu. Jeśli przechodzisz do wersji z osobną pamięcią, [przenieś notatki](./import-export#moving-to-another-device).

## Instalacja z przeglądarki {#installing-memo-from-your-browser}

Na komputerze i telefonie możesz zainstalować Memo jako aplikację internetową (PWA) z własną ikoną i osobnym oknem.

- **Chrome lub Edge na komputerze:** użyj ikony instalacji na końcu paska adresu.
- **Chrome na Androidzie:** otwórz menu przeglądarki i dodaj Memo do ekranu głównego.
- **Safari na iPhonie lub iPadzie:** wybierz **Udostępnij**, a potem **Dodaj do ekranu początkowego**.

::: warning Na iPhonie i iPadzie najpierw zainstaluj, potem pisz
Memo uruchamiane z ekranu początkowego przechowuje notatki oddzielnie od Safari. Jeśli masz już notatki w Safari, utwórz tam kopię zapasową i zaimportuj ją w zainstalowanym Memo.
:::

Po pierwszej wizycie Memo otwiera się też bez internetu, niezależnie od tego, czy je zainstalujesz.

## Ochrona przed utratą notatek {#protecting-your-notes}

Memo nie synchronizuje notatek między urządzeniami. Wyczyszczenie danych strony usuwa notatki z przeglądarki, a odinstalowanie osobnej aplikacji na Androida usuwa zapisane w niej notatki.

Regularnie twórz [kopię zapasową](./import-export#making-a-backup) i przechowuj ją poza urządzeniem.
