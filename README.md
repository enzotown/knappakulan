# Knäppa kulan

Knäppa kulan is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://knappakulan.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/knappakulan

> Håll kulan, dra bakåt så att gummibandet spänns och släpp — bandet slungar kulan mot den kritade ringen. Kulorna som far ut är vunna, och rösten räknar dem ett, två, tre …

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

En klassisk kul-lek (»spela kula« / kul i ring) för barn 4–7 år. Kulorna ligger
i en kritad ring på grusplanen. Barnet håller på sin egen kula, drar **bakåt**
så att gummibandet spänns och släpper: bandet slungar kulan mot ringen, och de
kulor som far ut ur ringen är vunna. Rösten räknar dem — »Ett!«, »Två!« — och
Kotten hejar. Inget kan förloras: en bom ger ett vänligt ord, och nästa kula
ligger redan i handen.

Live: https://knappakulan.shipholm.dev

## Vad som finns i mappen

| Fil | Vad den är |
| --- | --- |
| `index.html` | hela skalet (canvas, manifest, service worker, röstscripten) |
| `app.js` | spelet: layout, fysik, ritning, inmatning, testkrok `window.__kk` |
| `kotten.js` | figuren Kotten, kopierad från `spel/kulaihalet/` |
| `sma-ljud.js` | tyst pet när ett tryck inte låter något annat |
| `ljud/roster.txt` | meningarna appen säger (20 rader) |
| `ljud/knappakulan-NN.mp3` | röstfilerna från Shipholms `speak` (röst `omni`, fart 0.9) |
| `ljud/lines.js` | `window.__ROST = { mening: id }` |
| `ljud/rosten.js` | uppspelningen (pool, upplåsning vid första tryck, abort-omförsök) |
| `larare.html` | lärarsida: målgrupp, vad som tränas, Lgr22, lekens ursprung |
| `sw.js` | offline-cache efter första besöket |
| `manifest.webmanifest` | »Lägg till på hemskärmen« |

## Mekaniken

**Spännet är kraften.** Kulan följer fingret, men bara bakåt: bandet är fäst i
två träpinnar och spänns i den riktning man drar. Släpper man slungas kulan i
*den* riktningen — `STRETCH = 2,35` gånger spännet — och rullar sedan mot
friktionen `KD = 4,0` (stoppsträcka = fart / friktion). Riktningen är alltså
något barnet kan sikta med: dra rakt bakåt från ringen och kulan far mot ringen.

- **Kraftmätaren** är den färgade ringen kring kulan: grön när bandet är löst,
  röd när det är spänt så hårt det går. Den streckade linjen visar vart kulan
  far och den gula ringen var den stannar — pekhjälp i stället för instruktioner.
- **Fyra rundor:** 5, 6, 7 och 8 kulor. Ringen flyttas längre bort för varje
  runda (och lutar lite annorlunda), så spännet måste bli längre och sikten
  bättre. Den sista rundan har alla åtta kulorna.
- **Domen kommer först när det slutat rulla.** Efter skottet väntar spelet
  0,75 sekunder innan det säger något, så att kulor som rullar ut ur ringen
  hinner stanna utanför — annars hade ett bra skott kunnat dömas som en bom.
- **Rösten räknar kulorna** med ett ord när de far ut, och när alla är ute
  kommer en melodi och konfetti. Fyra rundor ger fyra stjärnor och fest, där
  barnet får knäppa hur många kulor det vill.
- **Missar straffar inte.** Fel riktning (»Nästan! Dra bakåt, bort från
  ringen.«), för kort spänn (»Nästan! Spänn lite mer.«) eller förbi (»Oj! Den
  rullade förbi ringen.«) ger bara ett vänligt ord — inga poäng, ingen klocka,
  ingen tur som tar slut. Efter två bommar tänds en hjälplinje från kulan till
  ringen, och om barnet väntar 11 sekunder tänds den av sig själv.
- **Allt räknas om i `layout()`** vid varje vridning: porträtt och landskap,
  iPad och telefon. Träpinnarna, ringen, kulorna, röstknappen och Kotten får
  plats utan att något hamnar utanför kanten.

## Testkroken

```js
window.__kk.state()          // läge, runda, stjärnor, antal, ute, miss, spann, __errs
window.__kk.rects()          // layouten i pixlar (plan, kula, ring, pinnar, knappar)
window.__kk.start()          // börja från början
window.__kk.mot(i)           // skjut ett perfekt skott mot kula i (i = index eller mål)
window.__kk.spann(len, grad) // spänn bandet ett givet antal pixlar (grad = riktning)
window.__kk.tick(60)         // spola spelet 60 bildrutor (kör update, inte draw)
window.__kk.auto(400)        // spela hela leken -> »fest«
```

`__kk.tick` kör bara `update()`, inte `draw()`, så en skärmbild behövs efter en
`tick` innan layouten läses — annars kan `rects()` svara med gammal geometri.

## Källor

Leken är den svenska kul-leken i ring, på engelska *ring game* och en av
många varianter av *marbles*. Källor: Wikipedia, *Kulspel* (ring-spelet med
startpott, kasta från ett streck, och de olika kulslagen — »långkrock«,
»pyramid«, »dankar« om stålkulorna); Antiscreen, *How to Play Marbles*
(kritad cirkel, kulan i mitten, skjuts med tummen, »keepsies« — vinnaren
behåller kulorna); Lilach Bullock, *How to Play Marbles* och Marblespins,
*How to Play Marbles* (regler för ringen, avståndet, att skjuta med knogen i
marken); Institutet för språk och folkminnen, *I minnet är leken livet*
(skolgårdslekarna kring kulor och deras namn och regler i Sverige).

## Bra att veta

Innehållet är AI-skrivet när spelet byggdes och ligger färdigt i appen. Inget skickas
till någon AI när barnet spelar, inget barns data lämnar enheten, och barnet kan inte få
ett oväntat svar. Inga konton, ingen reklam, ingen tidspress, inga förlusttillstånd.

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
