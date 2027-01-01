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

## Zaszyfrowana kopia {#encrypted-backup}

Zwykłą kopię przeczyta każdy, kto ją dostanie. Zaszyfrowaną otwiera tylko Twoja **karta-klucz**, więc możesz ją trzymać w dowolnej chmurze, wysłać do siebie e-mailem albo zostawić u znajomych.

Karta-klucz ma kod QR, a robi ją dla Ciebie Memo. Nie trzeba wymyślać ani pamiętać żadnego hasła.

<Steps>

1. **Utwórz kartę-klucz**
   Otwórz ustawienia, znajdź **Zaszyfrowana kopia** i naciśnij <span class="icon i-key-round"></span> **Utwórz kartę-klucz**.

2. **Wydrukuj kartę**
   Naciśnij <span class="icon i-printer"></span> **Wydrukuj kartę** i trzymaj ją z ważnymi dokumentami. Papier nie zepsuje się razem z urządzeniem i nikt nie wykradnie go przez internet. Jeśli nie masz drukarki, zapisz kartę jako obrazek lub tekst albo skopiuj jej kod do menedżera haseł. Potem naciśnij **Mam ją w bezpiecznym miejscu**.

3. **Zapisz zaszyfrowaną kopię**
   Dostaniesz jeden plik z końcówką `.memo`. Trzymaj go, gdzie chcesz. W aplikacji na Androida i w Safari możesz też nacisnąć **Udostępnij**, żeby od razu go wysłać.

</Steps>

Kartę robi się raz. Używają jej wszystkie następne kopie, a **Pokaż kartę-klucz** wyświetla ją ponownie.

::: warning Trzymaj kartę osobno
Nie tylko na tym urządzeniu: jeśli je zgubisz, przepadnie razem z nim. I nie obok kopii: kto ma jedno i drugie, przeczyta Twoje notatki. Bez karty nikt nie otworzy zaszyfrowanej kopii i nikt nie dorobi do niej nowej.
:::

### Otwieranie zaszyfrowanej kopii {#opening-an-encrypted-backup}

[Zaimportuj ją](#importing) jak każdy inny plik. Jeśli to urządzenie nie zna jeszcze karty, Memo powie, która jest potrzebna. Możesz:

- zeskanować kartę aparatem
- wybrać plik: obrazek lub zdjęcie karty albo plik tekstowy z jej kodem. Na komputerze można go też upuścić na okno albo wkleić
- wpisać kod, jeśli nic innego nie działa: naciśnij **Mogę tylko wpisać kod**

### Zmiana karty {#changing-the-card}

**Użyj innej karty** przyjmuje kartę, którą już masz, na przykład z drugiego urządzenia: jedna karta może otwierać kopie ze wszystkich. **Zrób nową kartę** przydaje się, gdy starą mógł zobaczyć ktoś inny.

::: danger Stare kopie potrzebują starej karty
Nowa karta nie otwiera kopii zrobionych wcześniej. Dlatego Memo każe najpierw przepisać numer obecnej karty. Zanim się zgodzisz, wydrukuj starą kartę i trzymaj ją tak długo, jak tamte kopie.
:::

Karty używane wcześniej Memo trzyma w sekcji **Poprzednie karty**, gdzie można je wydrukować ponownie, ale tylko na tym urządzeniu. Kartę, którą nie zamknięto jeszcze żadnej kopii, zmienia bez pytania.

Jeśli zgubisz wydruk, ale Memo nadal działa, nic się nie stało: wybierz **Pokaż kartę-klucz** i wydrukuj ją jeszcze raz.

## Eksport notatek {#exporting-notes}

Aby zabrać jedną notatkę, otwórz ją i wybierz **Eksportuj** w menu <span class="icon i-ellipsis-vertical"></span> u góry. Notatka bez załączników staje się jednym plikiem `.md`. Z załącznikami dostaniesz ZIP, w którym są też pliki. Aby wyeksportować kilka, [zaznacz je](./organizing#several-notes-at-once) i wybierz **Eksportuj** w menu <span class="icon i-ellipsis-vertical"></span> **Więcej czynności**.

## Import {#importing}

Naciśnij <span class="icon i-file-up"></span> **Importuj pliki** w sekcji **Kopia zapasowa** w ustawieniach i wybierz jeden lub więcej plików. Dopóki nie masz notatek, tę samą możliwość daje ekran główny.

| Plik | Czym się stanie |
| --- | --- |
| Kopia zapasowa albo ZIP lub `.md` wyeksportowany z Memo | Notatki wracają takie, jakie były |
| Zaszyfrowana kopia (`.memo`) | To samo, po pokazaniu karty-klucza |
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

Zrób kopię na starym urządzeniu, wyślij plik ZIP na nowe i tam go zaimportuj. Jeśli wysyłasz go e-mailem albo przez chmurę, lepiej niech to będzie kopia [zaszyfrowana](#encrypted-backup). To kopia, a nie połączenie: późniejsze zmiany na jednym urządzeniu nie trafią na drugie.

Tak samo zmienisz przeglądarkę albo przejdziesz z przeglądarki na aplikację na Androida w tym samym telefonie.

## Udostępnianie {#sharing}

**Udostępnij** jest w menu <span class="icon i-ellipsis-vertical"></span> otwartej notatki, a dla zaznaczonych w **Więcej czynności**. Na telefonie otwiera zwykłe menu udostępniania, więc notatkę można wysłać wiadomością lub e-mailem. Gdzie takiego menu nie ma, Memo kopiuje tekst do schowka. Tekst jest w formacie Markdown, który rozumie wiele aplikacji.

Załączniki są dołączane, jeśli system potrafi je przyjąć. Jeśli nie, Memo proponuje przycisk **Pobierz pliki**, żeby można było dołączyć je do wiadomości samodzielnie.

**Kopiuj sformatowane** umieszcza w schowku sformatowany tekst do wklejenia w e-mailu lub dokumencie: nagłówki, listy, tabele i pola zadań. Gdzie formatowanie nie jest przyjmowane, na przykład w komunikatorach lub Notatniku, dostaniesz czytelny zwykły tekst bez znaczników Markdown. Zdjęcia i nagrania są w nim tylko wymienione z nazwy; same pliki daje **Pobierz pliki**.
