# Changelog

Wersje mamcarz.com numerujemy jako **ROK.TYDZIEŃ.KOLEJNE-WYDANIE** (tydzień ISO). To nie jest semver. Najnowsze wydanie jest na górze. Numer podbijamy tylko przy cięciu wydania; zwykłe PR-y nie ruszają tego pliku ani `version.js`. Ten sam tydzień ISO → tylko kolejny numer wydania. Nowy tydzień → `ROK.NOWY_TYDZIEŃ.1`.

Konkretny build wskazujemy skrótem commita w runbooku albo tutaj, nie w HTML strony.

## Wersja 2026.52.6 z dnia 25 grudnia 2026

Strony Neuroscience Design PL i EN oraz indeksy llms opisują wydanie 3.0.0. Pod filmami jest nowa sekcja z linkiem do galerii Play the Bug: siedem par stron, wada obok poprawionej wersji. Opis zakresu wymienia też test, który można uruchomić z klonu repozytorium poleceniem `npm run demo`.

## Wersja 2026.52.5 z dnia 23 grudnia 2026

Strony Neuroscience Design PL i EN oraz indeksy llms opisują wydanie 2.5.0 z nowym przewodnikiem po stronach sprzedażowych. Do oceny odpowiedzi agenta służy teraz 100 scenariuszy.

## Wersja 2026.52.4 z dnia 21 grudnia 2026

Na stronach Neuroscience Design PL i EN oraz w indeksach llms opisano wydanie 2.4.1. Do zestawu oceny odpowiedzi agenta dołączyło 28 scenariuszy z praktyki.

## Wersja 2026.52.3 z dnia 21 grudnia 2026

Obie wersje językowe strony Neuroscience Design opisują wydanie 2.4.0 i nowy przewodnik o wyszukiwaniu na długich listach.

## Wersja 2026.52.2 z dnia 21 grudnia 2026

Znak fali Neuroscience Design pojawia się na polskiej i angielskiej stronie projektu oraz w podglądzie udostępnianego linku.

## Wersja 2026.52.1 z dnia 21 grudnia 2026

Na stronie Neuroscience Design można otworzyć bezpłatny przegląd własnej strony w dwóch szerokościach, zapisać wynik do PDF i skopiować prompt do agenta.

## Wersja 2026.51.8 z dnia 20 grudnia 2026

Po wypróbowaniu dema Neuroscience Design w obu językach można przejść do repozytorium i dodać projekt do ulubionych na GitHubie.

## Wersja 2026.51.7 z dnia 20 grudnia 2026

W obu językach można napisać do Pawła z poziomu strony, skopiować adres lub otworzyć kalendarz bez opuszczania serwisu. Formularz dopasowuje temat do podstrony, chroni zgłoszenia przez Turnstile i zachowuje treść przy błędzie. Czat otwiera się na żądanie i pozwala poprawić pytanie po nieudanej próbie.

## Wersja 2026.51.6 z dnia 20 grudnia 2026

Na obu stronach Neuroscience Design 2.3.0 można rozwinąć historię przykładowego zamówienia i sprawdzić, które informacje pozostają widoczne na telefonie i komputerze.

## Wersja 2026.51.5 z dnia 17 grudnia 2026

Z polskiej i angielskiej strony Neuroscience Design można otworzyć wtyczkę w Claude Directory. Link znajduje się obok przycisku dema i w sekcji instalacji.

Treść pochodzi z commita `ab7bef6`. Wspólny token zasobów to `20261217-flightplan-12`.

## Wersja 2026.51.4 z dnia 17 grudnia 2026

Na polskiej i angielskiej stronie Neuroscience Design oraz w indeksie dla asystentów AI widnieje wersja 2.2.4.

Treść pochodzi z commita `aa6d660`. Wspólny token zasobów to `20261217-flightplan-11`.

## Wersja 2026.51.3 z dnia 17 grudnia 2026

Na stronie Neuroscience Design 2.2.3 można sprawdzić, co się dzieje po jednym lub dwóch szybkich kliknięciach „Zapisz”. Dwa warianty formularza pokazują liczbę żądań i zapisów. Demo działa lokalnie w przeglądarce po polsku i angielsku. Bez JavaScriptu można przeczytać porównanie i test utraty potwierdzenia.

Przed demonstracją opowiadam, jak wieloletnia praktyka projektowania interfejsów i wyniki badań złożyły się na Neuroscience Design.

Treść pochodzi z commita `d8783dc`. Wspólny token zasobów to `20261217-flightplan-10`.

## Wersja 2026.51.2 z dnia 17 grudnia 2026

Na stronie Neuroscience Design 2.2.2 można wybrać instrukcję instalacji wtyczki do narzędzi Codex, Grok Build CLI i Claude Code. Opis projektu w profilu i na podstronie uwzględnia wszystkie trzy narzędzia po polsku i angielsku.

Treść pochodzi z commita `4125631`. Wspólny token zasobów to `20261217-flightplan-9`.

## Wersja 2026.51.1 z dnia 17 grudnia 2026

W profilu „O mnie” pojawił się projekt Neuroscience Design. Na nowej podstronie można prześledzić trzy stany płatności, wypróbować polecenie do audytu formularza i przejść do repozytorium. Obie wersje językowe działają również bez JavaScriptu.

Treść pochodzi z commita `07e291a`. Wspólny token zasobów to `20261217-flightplan-8`.

## Wersja 2026.47.2 z dnia 20 listopada 2026

Na profilu pojawiła się informacja o członkostwie w Fundacji Nowe Przestrzenie. Strona wystąpień zawiera opis Safe Space Summit, program i dwa zdjęcia z konferencji w wersji polskiej i angielskiej. Commit treści: `2ed93da`.

## Wersja 2026.47.1 z dnia 20 listopada 2026

- Na telefonie linki do trzech obszarów działalności są dostępne pod opisem strony w obu językach.
- Otwarcie menu przenosi fokus na pierwszą pozycję. Powiększony tekst zawija się na wąskim ekranie.
- Commit poprawek: `1a05f8f`. Token zasobów: `20261120-flightplan-6`.

## Wersja 2026.44.1 z dnia 27 października 2026

Wydanie wyrównuje repozytorium z produkcją. Wersja opublikowana na mamcarz.com 18 października 2026 (nowa strona główna i profil „O mnie”) nie miała źródeł w `main`. To wydanie odtwarza je z publicznej strony i łączy z poprawkami z PR #20.

### Strona

- Strona główna po polsku i angielsku ma układ z produkcji: obietnica marki z portretem, trzy obszary pracy (doradztwo, aplikacje operacyjne, lotnictwo) z jednym potwierdzonym przykładem każdy, krótkie „O mnie” i kontakt.
- Są osobne strony `/o-mnie/` i `/en/o-mnie/` z profilem, wybranym doświadczeniem, wykształceniem i licencjami lotniczymi. Link „O mnie” (EN: „About”) jest w menu i stopce wszystkich stron.
- W sekcji kontaktu jest zdjęcie z uniesionym kciukiem z PR #20.
- Zostają poprawki z PR #20: czytelniejsze kolory etykiet, tekst zastępczy czatu bez JavaScriptu pisany w pierwszej osobie i prostszy wstęp do listy aplikacji.

### Pod spodem

- Nowy token zasobów `20261027-flightplan-5`. Produkcja serwowała inny arkusz stylów pod starym tokenem, więc nowy token wymusza pobranie aktualnego CSS.
- Rejestr faktów opisuje, gdzie każdy fakt jest dziś publikowany. Fakty zdjęte ze strony głównej przy przebudowie mają datę `unpublished_since` zamiast fałszywej powierzchni publikacji.

To cięcie nie wdraża Cloudflare Pages ani Workera.

## Wersja 2026.39.1 z dnia 21 września 2026

Pierwsze wydanie w numeracji produktowej. Zbiera to, co weszło na `main` po redesignie Flight Plan, w tym warstwę Jev w czacie (PR #14).

### Czat na stronie

- Przed odpowiedzią modelu czat może raz przejść przez warstwę Jev (TypeSafe). Jev nie pisze treści dla odwiedzającego: ocenia intencję, spam, próby jailbreak oraz pytania wysokiego ryzyka (klienci, wyniki, liczby, licencje, bieżący status).
- Gdy Jev nie odpowie, przekroczy czas albo zwróci nieczytelny wynik, czat działa dalej jak dotychczas. Odwiedzający nadal dostaje odpowiedź modelu.

### Strona

- Są publiczne strony polityki prywatności po polsku i angielsku: bez ciasteczek, bez analityki, z opisem limitu czatu.
- Na stronie głównej potwierdzone relacje projektowe są pogrupowane według sektorów.
- Zdjęcie w hero jest czytelniejszym portretem.
- Stopka ma przezroczystą sygnaturę; w portfolio jest karta FilmoLot.pl.

To cięcie nie wdraża Cloudflare Pages ani Workera. Worker z Jev był już wdrażany osobno po scaleniu PR #14.
