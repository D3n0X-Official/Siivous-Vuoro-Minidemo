# Sairauspoissaolon sijaisautomaatti

selaindemo siivousyrityksen vuorosuunnitteluun. Työnjohtaja voi merkitä työntekijän sairaaksi, vapauttaa vuoron ja hakea ehdokkaita pätevyyksien, päällekkäisten vuorojen ja viikkotuntirajan perusteella.

Demo käyttää vain kuvitteellista esimerkkidataa. Se ei yhdisty oikeisiin järjestelmiin eikä sisällä oikeita henkilötietoja.

## Käynnistäminen

Sovelluksessa ei ole build-vaihetta tai riippuvuuksia.

1. Avaa `index.html` selaimella.
2. Tietokoneella voit käynnistää myös paikallisen palvelimen komennolla `python -m http.server 8000`.
3. Avaa osoite `http://localhost:8000`.

Tila tallentuu selaimen localStorageen.

## Kolme esimerkkitilannetta

### Tiistaina tavallinen sijainen löytyy

1. Avaa tiistain Terveysasema-vuoro.
2. Merkitse Mikko sairaaksi.
3. Valitse **Etsi sijainen**.
4. Tiina näkyy sopivana ehdokkaana, kunhan vuoro ei ole päällekkäin.

### Tiistaina ei yhtään sopivaa sijaista

1. Avaa tiistain Koulu-vuoro.
2. Merkitse ensin Aino ja sitten Pekka sairaaksi.
3. Valitse **Etsi sijainen**.
4. Demossa lukee, että sopivaa sijaista ei ole. **Eskaloida vuoro** lisää lokiin viestiluonnoksen asiakkaalle.

### Keskiviikkona vain ylityö mahdollinen

1. Avaa keskiviikon Toimisto-vuoro.
2. Merkitse Nora sairaaksi.
3. Valitse **Etsi sijainen**.
4. Aino näkyy vain ylityömahdollisuutena, koska vuoro vie hänen viikkotunnit ylille 40 tunnin rajan.
5. Ylityö vaatii erillisen **Hyväksy ylityönä** -napin painalluksen.

## Tärkeimmät valinnat

- Tein käyttöliittymän pelkällä HTML:llä, CSS:llä ja JavaScriptillä. Näin esitehtävän voi avata suoraan selaimessa.
- Sijoitussäännöt ovat tiedostossa `rules.js`. Ne on erotettu käyttöliittymästä, jotta niitä on helppo testata ja muuttaa.
- Tila tallentuu localStorageen. Tallennus ja teeman tallennus on laitettu try/catchin sisään.
- Sijaiselta vaaditaan pätevyys, sairaus ei saa olla voimassa ja vuoro ei saa olla päällekkäin.
- Viikkoraja on 40 tuntia. Rajan ylitys ei estä valintaa automaattisesti, vaan vaatii erillisen vahvistuksen.
- Käytän kuvitteellisia nimiä ja kohteita. Demossa on tumma ja vaalea teema sekä responsiivinen näkymä.

## Testaus

Toteutin pienet yksikkötestit sääntölogiikalle Node.js:n node:test-työkalulla. Testit ajetaan komennolla:

`node --test rules.test.js`

Testit tarkistavat pätevyyden ja sairauden, valitun ehdokkaan tunnit, päällekkäisen vuoron sekä ylityörajauksen.

## Keskeneräiset asiat

- Ei ole kirjautumista eikä eri käyttäjärooleja.
- Ei ole oikeaa taustajärjestelmää, joten tiedot tallentuvat vain yhteen selain-istuntoon.
- Ei lähetetä oikeita tekstiviestejä tai asiakasviestejä; eskalaatiossa on vain kopioitava viestiluonnos.
- Vuoroja ei synkronoida usealle laitteen selaimelle.
