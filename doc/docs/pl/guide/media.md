---
title: Zdjęcia, nagrania i dyktowanie
description: Dodawaj do notatek zdjęcia, dźwięk i wideo, nagrywaj je w Memo albo dyktuj tekst zamiast pisać.
order: 4
---

# Zdjęcia, nagrania i dyktowanie

W każdej notatce i na każdej liście zadań znajdziesz następujące przyciski:

| Przycisk | Co robi |
| --- | --- |
| <span class="icon i-image-plus"></span> **Dodaj zdjęcie** | Dołącza obraz z urządzenia |
| <span class="icon i-music"></span> **Dodaj audio** | Dołącza plik dźwiękowy |
| <span class="icon i-video"></span> **Dodaj wideo** | Dołącza plik wideo |
| <span class="icon i-circle-dot"></span> **Nagraj** | Pozwala nagrać dźwięk lub wideo albo zrobić zdjęcie |
| <span class="icon i-mic"></span> **Dyktuj** | Zapisuje to, co mówisz |

Obraz można też wkleić albo przeciągnąć z innego okna.

W notatce obraz pojawia się w miejscu kursora, a odtwarzacz nagrania na końcu tekstu. Na liście zadań wszystkie multimedia pojawiają się nad zadaniami. Aby usunąć nagranie, wybierz **×** obok jego nazwy. Aby je przywrócić, wybierz **Cofnij**. Na ekranie głównym możesz przeglądać zdjęcia i odtwarzać nagrania bez otwierania notatki.

## Nagrywanie {#recording}

<div class="shots">
<figure>
<Image src="/screenshots/pl/guide/recording-light.png" dark="/screenshots/pl/guide/recording-dark.png" alt="Nagrywanie dźwięku z czasem i miernikiem poziomu" />
<figcaption>Nagrywanie: pasek wskazuje poziom dźwięku</figcaption>
</figure>
<figure>
<Image src="/screenshots/pl/guide/dictation-light.png" dark="/screenshots/pl/guide/dictation-dark.png" alt="Dyktowanie z pokazanymi rozpoznanymi słowami" />
<figcaption>Dyktowanie: podgląd rozpoznanego tekstu</figcaption>
</figure>
</div>

<Steps>

1. **Wybierz Nagraj**
   Jeśli pojawi się prośba o dostęp do mikrofonu lub kamery, zezwól na dostęp stronie Memo w przeglądarce lub PWA. W osobnej aplikacji na Androida przyznaj uprawnienia aplikacji Memo.

2. **Wybierz Audio, Wideo lub Zdjęcie**
   Przy nagrywaniu dźwięku sprawdź, czy pasek reaguje na głos. Jeśli urządzenie ma kilka kamer, możesz wybrać **Przełącz kamerę**.

3. **Dodaj nagranie lub zdjęcie**
   Wybierz **Zacznij nagrywać**, a następnie **Zakończ i dodaj**. Aby zrezygnować z nagrania, wybierz **Odrzuć**. W trybie zdjęć wybierz **Zrób zdjęcie**.

</Steps>

Naciśnięcie <kbd>Esc</kbd> lub wybranie **Wstecz** nie przerywa nagrywania.

## Dyktowanie {#dictation}

Wybierz <span class="icon i-mic"></span> **Dyktuj** i zacznij mówić. W panelu na dole zobaczysz stan mikrofonu i rozpoznany tekst. Memo wstawia tekst w miejscu kursora lub w bieżącym zadaniu. Na koniec wybierz **Zatrzymaj**. Po dłuższej ciszy dyktowanie może zakończyć się automatycznie. Memo wyświetli wtedy komunikat.

Mów w języku widocznym w panelu. Możesz go zmienić także w trakcie dyktowania. Memo zapamięta wybór w polu **Język dyktowania** w [ustawieniach](./settings#language).

::: info Dokąd trafia mój głos?
Sposób rozpoznawania mowy zależy od przeglądarki lub telefonu. W trybie lokalnym dźwięk pozostaje na urządzeniu. W trybie online przeglądarka lub telefon wysyła dźwięk do usługi rozpoznawania mowy. Przed pierwszym użyciem tej usługi Memo pyta o zgodę.
:::

Jeśli przeglądarka nie obsługuje rozpoznawania mowy, po wybraniu **Dyktuj** zobaczysz komunikat. Na telefonie możesz wtedy użyć mikrofonu na klawiaturze. W razie innych problemów zobacz [Dyktowanie nie działa](/pl/troubleshooting#dictation-does-not-work).

## Pliki połączone i kopie {#linked-files-and-copies}

W Chrome i Edge Memo zwykle zapisuje **odwołanie do pliku** zamiast jego kopii. Oszczędza to miejsce, ale po przeniesieniu lub usunięciu oryginału Memo nie będzie mogło go odczytać.

W innych przeglądarkach i w osobnej aplikacji na Androida Memo przechowuje własne kopie plików. Niezależnie od wersji zapisuje też kopie nagrań oraz plików dodanych przez wklejenie, przeciągnięcie lub import.

::: tip Prośba o przywrócenie dostępu?
Po ponownym uruchomieniu przeglądarka może poprosić o zgodę na odczyt pliku. Wybierz **Przywróć dostęp do pliku** i potwierdź.
:::
