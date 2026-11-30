- [x] Confermata ricostruzione delle singole schede.
- [x] Direzione visiva e palette originale rilevata dal CSS.
- [x] Raccolta sitemap, testi e immagini.
- [x] Implementazione home, archivi, schede, pagine.
- [x] Verifica desktop/mobile e generazione build.

Verificati 70 URL progetto e 6 pagine, filtri, scroll, reazione al mouse, galleria da tastiera, menu mobile e build. Tre file immagine non sono scaricabili dalla fonte, segnalati nelle rispettive gallerie. Contatti apre il programma di posta.

## Seconda iterazione
- [x] Carousel con autoplay, comandi, swipe, collegamento.
- [x] Griglia home semplificata, ordine e toggle 6/12.
- [x] Verifica e consegna.

## CMS
- [x] Accesso personale Google / email, con ruoli server e nessuna registrazione pubblica.
- [x] Archivio Turso: import ripetibile di 70 progetti, snapshot bozza/pubblicato, metadata e selezione carosello.
- [x] Editor `/admin` e upload immagini; lettura pubblica senza bozze.
- [x] Test pubblicazione, autorizzazione, immagini e regressioni sito.

Schema applicato a Turso e 70 progetti importati (`bun run db:push` e `bun run db:seed:atelier` da `packages/web`; il seed non sovrascrive). Verificati tutte le schede, carosello, accesso negato senza sessione e con ruolo non autorizzato, editor, foto private in bozza, pubblicazione e accesso email in ambiente di prova isolato. L’anteprima apre la pagina di accesso Google; il titolare deve completare il primo accesso. Nessuna pubblicazione sul dominio effettuata.

## Accesso email del titolare
- [x] Credenziale amministratore creata in Turso, senza registrazione pubblica o primo accesso Google.
- [x] Corretto il controllo Origin nell’anteprima. Verificati la build, i sei endpoint protetti e il rifiuto di una password errata dal browser mobile.
- [ ] Primo accesso con la password effettiva da parte del titolare.
