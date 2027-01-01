---
title: Własny egzemplarz
order: 4
---

# Własny egzemplarz

Memo to zestaw plików statycznych bez części serwerowej, więc nada się prawie każdy serwer WWW. Ta strona zakłada, że wiersz poleceń nie jest Ci obcy.

Potrzebujesz [Node.js](https://nodejs.org){target="_blank" rel="noopener"} z npm.

```sh
git clone https://github.com/dominikcz/memo.git
cd memo
npm install
npm run build
```

Wynik jest w folderze `build`: aplikacja oraz ta dokumentacja w `build/doc`.

<Steps>

1. **Opublikuj pliki pod adresem `/memo/`**
   Skopiuj zawartość `build`, razem z plikami ukrytymi, tak by była dostępna pod `https://twój-serwer/memo/`. Aby użyć innej ścieżki, zmień `base-path.js` przed budowaniem.

2. **Sprawdź serwer**
   Potrzebne ustawienia są już w wyniku: `.htaccess` dla Apache (z włączonym `mod_rewrite` i `AllowOverride All` dla folderu) oraz `web.config` dla IIS (z modułem [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite){target="_blank" rel="noopener"}). Jeśli błąd 500 zwraca tylko dokumentacja, serwer nie pozwala plikowi `.htaccess` wyłączyć `MultiViews`: zezwól na to przez `AllowOverride All`. Na innym serwerze przekieruj `/memo` na `/memo/`, ustaw `200.html` jako dokument domyślny i zwracaj go też dla nieznanych adresów poniżej `/memo/`. Zrób to samo dla `/memo/doc/` z tamtejszym plikiem `200.html`.

3. **Używaj HTTPS**
   Przeglądarki pozwalają na pracę bez sieci, nagrywanie i dyktowanie tylko pod bezpiecznymi adresami. Wyjątkiem jest `localhost`.

</Steps>

Każda osoba, która otworzy Twój egzemplarz, ma własne notatki w swojej przeglądarce. Ty ich nie zobaczysz.

::: warning Wybierz adres na stałe
Przeglądarka trzyma notatki osobno dla każdego adresu. Po zmianie domeny albo przejściu z `http` na `https` Memo jest puste, a każdy musi przenieść swoje notatki kopią zapasową zrobioną pod starym adresem.
:::

Budowę kodu, testy i inne szczegóły opisuje [dokumentacja techniczna](https://github.com/dominikcz/memo/blob/main/TECHNICAL.md){target="_blank" rel="noopener"} (po angielsku).
