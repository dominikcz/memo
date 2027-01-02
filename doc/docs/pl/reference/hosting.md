---
title: Własny egzemplarz
order: 4
---

# Własny egzemplarz

Memo składa się z plików statycznych i nie wymaga uruchamiania kodu aplikacji na serwerze. Możesz je opublikować na większości serwerów WWW.

Zainstaluj [Node.js](https://nodejs.org){target="_blank" rel="noopener"} z npm. Następnie wykonaj w wierszu poleceń:

```sh
git clone https://github.com/dominikcz/memo.git
cd memo
npm install
npm run build
```

Po zakończeniu kompilacji znajdziesz aplikację w folderze `build`, a dokumentację w `build/doc`.

<Steps>

1. **Opublikuj pliki pod adresem `/memo/`**
   Skopiuj na serwer zawartość folderu `build` wraz z ukrytymi plikami. Udostępnij ją pod adresem `https://twój-serwer/memo/`. Aby użyć innej ścieżki, zmień `base-path.js` przed kompilacją.

2. **Sprawdź serwer**
   Wśród plików aplikacji znajdziesz `.htaccess` dla serwera Apache i `web.config` dla IIS. Apache wymaga włączenia `mod_rewrite` i ustawienia `AllowOverride All` dla folderu aplikacji. IIS wymaga modułu [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite){target="_blank" rel="noopener"}.

   Jeśli tylko dokumentacja zwraca błąd 500, sprawdź, czy Apache pozwala wyłączyć `MultiViews` w pliku `.htaccess`. Umożliwia to ustawienie `AllowOverride All`.

   Na innym serwerze przekieruj `/memo` na `/memo/`. Ustaw `200.html` jako dokument domyślny i zwracaj go też dla nieznanych adresów w `/memo/`. Tak samo skonfiguruj `/memo/doc/`, używając pliku `200.html` z folderu dokumentacji.

3. **Używaj HTTPS**
   Przeglądarki pozwalają na pracę bez sieci, nagrywanie i dyktowanie tylko pod bezpiecznymi adresami. Wyjątkiem jest `localhost`.

</Steps>

Memo zapisuje notatki w przeglądarce użytkownika. Nie wysyła ich na Twój serwer.

::: warning Wybierz adres na stałe
Przeglądarka rozdziela dane według protokołu, domeny i portu. Po zmianie domeny lub przejściu z `http` na `https` Memo nie ma dostępu do wcześniejszych notatek. Przed zmianą poproś użytkowników o utworzenie kopii zapasowej pod starym adresem. Po zmianie każdy użytkownik musi zaimportować swoją kopię pod nowym adresem.
:::

Więcej informacji o strukturze kodu i testach znajdziesz w [dokumentacji technicznej](https://github.com/dominikcz/memo/blob/main/TECHNICAL.md){target="_blank" rel="noopener"} (po angielsku).
