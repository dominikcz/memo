---
title: Import, eksport i udostępnianie
order: 7
---

# Import, eksport i udostępnianie

Memo eksportuje notatki w formacie Markdown, który obsługuje wiele innych aplikacji. Możesz wyeksportować wybrane notatki lub zapisać pełną kopię zapasową.

## Kopia zapasowa {#making-a-backup}

Memo przechowuje notatki tylko na urządzeniu, na którym powstały. Regularnie twórz kopie zapasowe.

<Steps>

1. **Otwórz ustawienia**
   Wybierz <span class="icon i-settings"></span> **Ustawienia** i przejdź do sekcji **Kopia zapasowa**.

2. **Zapisz plik ZIP**
   Wybierz **Zapisz pełną kopię zapasową**. Memo utworzy jeden plik ZIP. Przechowuj go poza tym urządzeniem.

</Steps>

Kopia obejmuje ustawienia i wszystkie notatki poza koszem, w tym notatki z archiwum. Zachowuje etykiety, kolory, terminy i załączniki. Jeśli Memo nie odczyta któregoś załącznika, wyświetli nazwę pominiętego pliku. Datę ostatniej kopii sprawdzisz w ustawieniach.

## Zaszyfrowana kopia {#encrypted-backup}

Zwykłą kopię może odczytać każdy, kto ma dostęp do pliku. Jeśli zamierzasz przechowywać kopię w chmurze lub wysłać ją pocztą elektroniczną, wybierz kopię zaszyfrowaną.

Do otwarcia zaszyfrowanej kopii potrzebna jest **karta-klucz** z kodem QR. Memo tworzy ją zamiast hasła.

<Steps>

1. **Utwórz kartę-klucz**
   W ustawieniach w sekcji **Zaszyfrowana kopia** wybierz <span class="icon i-key-round"></span> **Utwórz kartę-klucz**. Jeśli masz już kartę z innego urządzenia, wybierz **Użyj istniejącej karty**.

2. **Zachowaj kartę**
   Wybierz <span class="icon i-printer"></span> **Wydrukuj kartę** i przechowuj wydruk z ważnymi dokumentami. Aby zapisać kartę w pliku, wybierz **Eksportuj**, a potem **Obrazek** lub **Tekst**. Możesz też wybrać **Kopiuj** i wkleić kod do menedżera haseł. Na koniec wybierz **Mam ją w bezpiecznym miejscu**.

3. **Zapisz plik kopii**
   Wybierz **Zapisz zaszyfrowaną kopię**. Memo utworzy plik z rozszerzeniem `.memo`. W osobnej aplikacji na Androida i w Safari możesz też wybrać **Udostępnij**, aby od razu wysłać plik.

</Steps>

Memo używa tej samej karty do kolejnych kopii, dopóki jej nie zmienisz. Aby ją ponownie wyświetlić, wybierz **Pokaż kartę-klucz**.

::: warning Trzymaj kartę osobno
Zachowaj kartę poza urządzeniem i oddzielnie od kopii zapasowej. Kto ma dostęp do obu, może odczytać notatki. Jeśli stracisz wszystkie egzemplarze karty i jej kod, nie odzyskasz danych z zaszyfrowanej kopii.
:::

### Otwieranie zaszyfrowanej kopii {#opening-an-encrypted-backup}

[Zaimportuj kopię](#importing) jak każdy inny plik. Jeśli na urządzeniu nie ma odpowiedniej karty, Memo wyświetli jej numer. Wybierz jedną z opcji:

- **Zeskanuj aparatem**: skieruj aparat na kod QR na karcie.
- **Wybierz plik z kartą**: wskaż obraz lub zdjęcie karty albo plik tekstowy z kodem. Na komputerze możesz też przeciągnąć plik do okna lub wkleić go ze schowka.
- **Wpisz kod ręcznie**: przepisz kod z karty. Wielkość liter nie ma znaczenia.

### Zmiana karty {#changing-the-card}

Wybierz **Użyj innej karty**, aby korzystać z tej samej karty na kilku urządzeniach. Jeśli ktoś mógł uzyskać dostęp do obecnej karty, wybierz **Zrób nową kartę**.

::: danger Stare kopie potrzebują starej karty
Nowa karta nie otworzy wcześniejszych kopii. Przed zmianą wybierz **Wydrukuj starą kartę** i zachowaj wydruk tak długo, jak przechowujesz te kopie. Aby potwierdzić zmianę, przepisz numer obecnej karty.
:::

W sekcji **Poprzednie karty** możesz ponownie wydrukować karty używane na tym urządzeniu. Jeśli obecna karta nie posłużyła jeszcze do zaszyfrowania żadnej kopii, Memo nie pyta o potwierdzenie zmiany.

Jeśli zgubisz wydruk obecnej karty, ale nadal masz do niej dostęp w Memo, wybierz **Pokaż kartę-klucz** i wydrukuj ją ponownie.

## Eksport notatek {#exporting-notes}

Aby wyeksportować jedną notatkę, otwórz ją i wybierz **Eksportuj** w menu <span class="icon i-ellipsis-vertical"></span> u góry. Memo zapisze notatkę bez załączników jako plik `.md`, a notatkę z załącznikami jako archiwum ZIP z dołączonymi plikami.

Aby wyeksportować kilka notatek, [zaznacz je](./organizing#selecting-multiple-notes) i wybierz **Eksportuj** w menu <span class="icon i-ellipsis-vertical"></span> **Więcej czynności**.

## Import {#importing}

W ustawieniach w sekcji **Kopia zapasowa** wybierz <span class="icon i-file-up"></span> **Importuj pliki** i wskaż jeden lub kilka plików. Jeśli nie masz jeszcze notatek, na ekranie głównym możesz wybrać **Albo zaimportuj kopię zapasową**.

| Plik | Wynik importu |
| --- | --- |
| Kopia zapasowa lub plik ZIP albo `.md` z Memo | Notatki w stanie z chwili eksportu |
| Zaszyfrowana kopia (`.memo`) | Notatki z kopii po odszyfrowaniu odpowiednią kartą |
| Inne pliki Markdown i tekstowe | Notatka albo lista zadań. Jeśli Memo nie rozpozna rodzaju, poprosi o wybór |
| Obrazy, dźwięk i wideo | Notatka z dołączonym plikiem |

Przy imporcie kopii zapasowej wybierz **Przywróć ustawienia** lub **Tylko notatki**. Memo zachowa dotychczasowe notatki, kolory i etykiety.

<div class="shots">
<figure>
<Image src="/screenshots/pl/guide/import-light.png" dark="/screenshots/pl/guide/import-dark.png" alt="Memo pyta, czy każdy plik ma stać się notatką, czy listą" />
<figcaption>Wybór rodzaju notatki dla każdego pliku osobno lub dla wszystkich plików naraz</figcaption>
</figure>
</div>

Jeśli razem z plikiem Markdown wybierzesz obrazy, do których odwołuje się tekst, Memo wstawi je w odpowiednich miejscach.

### Ponowny import tych samych notatek {#importing-the-same-note-twice}

Nic nie zostanie nadpisane:

- notatka, którą już masz, jest pomijana
- notatka, która jest w koszu, wraca z niego
- jeśli notatka zmieniła się od czasu eksportu, zaimportowana wersja pojawi się obok, z dopiskiem „(kopia)” w tytule

## Przenoszenie notatek na inne urządzenie {#moving-to-another-device}

Na dotychczasowym urządzeniu utwórz kopię zapasową. Przenieś na nowe urządzenie plik ZIP lub plik `.memo` z kopią [zaszyfrowaną](#encrypted-backup). W przypadku kopii zaszyfrowanej przygotuj też odpowiednią kartę-klucz. Przekaż ją osobno, np. zeskanuj kod QR z wydruku podczas importu.

Na nowym urządzeniu wybierz **Importuj pliki** i wskaż plik kopii. Sprawdź, czy notatki i załączniki są dostępne, zanim usuniesz dane ze starego urządzenia. Memo nie synchronizuje późniejszych zmian.

Tak samo przeniesiesz notatki między przeglądarkami, z Safari do Memo na ekranie początkowym iPhone’a lub iPada oraz z przeglądarki do osobnej aplikacji na Androida. Na komputerze i Androidzie aplikacja zainstalowana z przeglądarki (PWA) zwykle korzysta z tych samych notatek co ta przeglądarka.

## Udostępnianie {#sharing}

Otwórz notatkę lub zaznacz kilka notatek. W menu <span class="icon i-ellipsis-vertical"></span> **Więcej czynności** wybierz **Udostępnij**. W systemowym menu udostępniania wybierz aplikację, np. pocztę lub komunikator. Jeśli menu jest niedostępne, Memo skopiuje tekst do schowka w formacie Markdown.

Jeśli system obsługuje udostępnianie załączników, Memo przekaże je razem z tekstem. W przeciwnym razie wybierz **Pobierz plik** lub **Pobierz pliki** i dołącz je do wiadomości samodzielnie.

Wybierz **Kopiuj sformatowane**, aby wkleić do wiadomości lub dokumentu tekst z nagłówkami, listami, tabelami i polami zadań. Jeśli aplikacja nie obsługuje formatowania, zobaczysz zwykły tekst bez znaczników Markdown. Memo kopiuje tylko nazwy zdjęć i nagrań. Same pliki pobierz osobno.
