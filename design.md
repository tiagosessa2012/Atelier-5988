# Atelier delle Verdure — direzione visiva
Portfolio editoriale italiano, con immagini e testi dello studio. Il nome dello studio e il titolo originale della home sono la copertina; le schede mantengono URL, testi, crediti e gallerie originali. Nessun backend o account necessario.

- Palette: nero #000, bianco #fff e verde originale #87af3f / #b6ce90; grigio #90918b per segni e dati, verde stemperato quasi bianco per la carta. Nero dominante per la tipografia.
- Tipografia: Josefin Sans originale per la navigazione, le didascalie e le schede; copertina con un serif editoriale dalla spaziatura stretta. Elementi indice con numeri tabulari.
- Impianto: testata sottile con logo originale, navigazione e social; copertina asimmetrica con fotografia di progetto su 60% della larghezza e didascalia da tavola di architettura. L'archivio usa tre colonne, filetti, numeri, fotografie senza angoli arrotondati. Le schede allineano racconto e galleria, con lightbox.
- Movimento: entrata a cascata e apparizioni al passaggio nello scroll; fotografie inclinate prospetticamente dal puntatore; prisma botanico 3D in CSS con piani traslucidi interattivi. Niente scroll vincolato. Touch e reduced motion mantengono accessibili le stesse informazioni.
- Pagine: home, archivio e categorie, 70 schede progetto, Studio, News, Media, Contatti e pagine legali quando presenti. Catalogo statico derivato dal sito, componenti React, asset locali.

## Aggiornamento home
Copertina con carousel dei progetti già in evidenza: scatto originale, rotazione di 5 secondi, comandi compatibili con swipe e tastiera, pausa, transizione prospettica breve. La griglia sotto la copertina non ha testata o filtri; 6 schede, poi altre 6 con «Esplora altro», richiudibili con «Mostra meno». Priorità Work in progress, New photos e poi tutti gli altri; dal più recente all'interno di ciascun gruppo. Le pagine dell’archivio e delle categorie restano invariate.

## Carosello essenziale
Avanzamento a 8,5 s con una linea verde sottile sotto l’immagine. Nessun comando visibile sotto la foto: primo terzo indietro, resto avanti; swipe e tasti freccia conservati. In basso sull’immagine, titolo animato su un gradiente leggero e freccia di apertura: sono gli unici due link alla scheda.

## Pannello privato
`/admin` sullo stesso sito, senza collegamenti pubblici. Carta calda, verde Atelier e testo nero; lista ricercabile con stato, editor a sezioni e schermata di accesso autonoma. Le bozze non modificano la versione online. Pannello, API e galleria su web; Better Auth, catalogo Drizzle/Turso e file Tigris privati fino alla pubblicazione.
