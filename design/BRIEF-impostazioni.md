# Brief — Impostazioni, da capo

Dominio: app
Data: 2026-12-17
Stato: decisioni prese. Anteprima in `design/explore/impostazioni-round-1/`, in attesa del via libera.
Sostituisce `BRIEF.md` (0.34, «panoramica a riquadri e pannello»).

## 1. Inventario di oggi (0.48.1)

31 sezioni in 8 categorie, circa 140 controlli. «Stili dei siti» compare solo se ne hai almeno uno.

| Categoria | Sezioni | Cosa si regola |
|---|---|---|
| Aspetto | Disposizione | 7 disposizioni pronte; lato di schede e barra laterale; colonna unica; modalità compatta e bordo che la richiama |
| | Preset | 16 preset con immagine; preset del workspace attivo |
| | Tema e colori | scuro, chiaro, OLED; 7 tinte; due colori a scelta; colori presi dallo sfondo; opacità delle barre; bagliore |
| | I miei preset | salva, usa, aggiorna, elimina, importa, esporta |
| | Sfondo | immagine, del tema o nessuno; uno diverso per workspace; 4 sfondi generati; sfocatura, luminosità, grana |
| | Interfaccia | carattere, densità, animazioni, dimensione del testo, angoli; 10 pulsanti della barra laterale e 8 delle barre |
| | Home | 7 riquadri, 3 animazioni, ripristino dell'aspetto |
| Ricerca e navigazione | Ricerca · Scorciatoie di ricerca · Stili dei siti | motore; scorciatoie `!` pronte e tue; siti con uno stile |
| Schede | Schede | sospensione, animazione, video in finestrella, archivio automatico e giorni |
| Privacy e sicurezza | Privacy e sicurezza | blocco acceso/spento, cancella cronologia, cancella cookie e dati |
| | Bitwarden · Password | installa o apri, Vault web, app; password vecchie di VARCO in sola lettura (esporta, cancella) |
| Blocco annunci | Blocco · Liste · Eccezioni · Registro | acceso/spento, aggiornamento, versione di prima, 5 liste, siti esclusi, registro con filtri |
| Telefono | Telefono | collegamento in casa e fuori, QR, telefoni abbinati |
| Estensioni | Estensioni | elenco, accesso ai siti, opzioni, rimuovi, Web Store, da file o cartella |
| Sistema | Command center · Launcher · Companion dei giochi · Guida · Aggiornamenti · Avvio e background · Notifiche · Browser e file · JARVIS · Importa da un altro browser · Dati · Informazioni | 12 sezioni senza un filo comune |

**Regolazioni che esistono ma qui mancano:**
- Raggruppa da sole le schede: solo nel pannello Schede.
- JARVIS acceso, lettura delle pagine, token: solo nel pannello JARVIS.
- Permessi dei siti: qui c'è solo il numero, si cambiano un sito alla volta dallo scudo.
- Siti autorizzati ad aprire altre app («non chiedere più»): **non si possono togliere da nessuna parte**.

## 2. Cosa non funziona

Provato in VARCO con un profilo di prova, tranne dove scritto.

**Difetti**
1. **Cinque dei sette riquadri della Home non fanno niente** (Link rapidi, Progetti, Cartelle di Windows, JARVIS, Pannello del workspace). Dalla 0.36 li governa «Personalizza la Home»; funzionano solo Logo e Ricerca.
2. **Tema chiaro:** i riquadri restano scuri, con testo scuro sopra. Quasi illeggibili.
3. **La tastiera perde il posto:** a ogni interruttore la pagina si ridisegna e il fuoco sparisce. Aprendo una categoria il fuoco resta fuori dal pannello: servono 16 Tab per arrivare al primo controllo. Spazio non apre i riquadri.
4. **Le conferme si annullano da sole:** se qualcosa cambia tra il primo e il secondo clic, «Conferma» torna «Cancella».
5. **«Tema chiaro» rapido fa perdere OLED:** accendi, spegni, e ti ritrovi nello scuro.
6. **Finestra da 780 px:** con una categoria aperta la casella di ricerca diventa un quadratino vuoto.

**Ricerca**
7. Trova solo parole scritte identiche: «pubblicita» senza accento, «cache», «zoom», «dark», «lingua» danno zero risultati.
8. Mostra sezioni intere, non l'impostazione: «tema» apre 8 sezioni. Non dice in che categoria stanno.
9. Aprendo la pagina non si può scrivere subito: la casella non ha il fuoco.

**Organizzazione**
10. Sistema è un cassetto. Command center, Launcher e Companion ci sono finiti in cima perché nessuno li aveva assegnati a una categoria.
11. Aspetto è alto 3.300 px, quasi cinque schermate, senza indice. «Ripristina l'aspetto» è in fondo, dentro Home.
12. Il blocco della pubblicità si accende in tre punti: riquadro, Privacy, Blocco annunci.
13. Metà pagina resta occupata dai riquadri sbiaditi mentre lavori nell'altra metà.
14. Le spiegazioni lunghe (Telefono 650 caratteri, Estensioni 690) hanno lo stesso peso dei controlli.
15. Con un preset del workspace, tema e colori sembrano non funzionare: lo spiega solo una riga in un'altra sezione (dal codice).

## 3. Decisioni prese (17 dicembre 2026)

| Tema | Scelta |
|---|---|
| Struttura | Indice a sinistra sempre visibile, una categoria alla volta a destra |
| Aspetto | Calmo, lo stesso linguaggio di F1 |
| Si toglie | I 5 riquadri della Home che non fanno niente, gli interruttori doppi, «Bagliore», la sezione Password quando è vuota |
| Si aggiunge | Link verso le app, permessi dei siti, JARVIS e gruppi di schede |
| Rimandato | «Ripristina» accanto a ogni voce cambiata |

## 4. Cosa tenere dalla 0.34

L'esplorazione del ramo `design/explore-impostazioni` è la pagina di oggi: fu ricopiata in VARCO con la 0.34.

- **Da tenere:** lo stato di ogni categoria in parole («Sospese dopo 30 min»); «Da sistemare» che porta alla riga in errore; la conferma in due passi; l'elenco delle categorie separato dal disegno, con i suoi test.
- **Da lasciare:** i riquadri grandi quasi vuoti, il pannello sopra la panoramica sbiadita, il maiuscolo spaziato, il vetro annidato, i 700 ms di movimento.

## 5. Riuscita

Trovare e cambiare un'impostazione in due passi: un clic nell'indice, oppure 2–3 lettere e Invio. Le stesse azioni riescono senza mouse.

## 6. Struttura

```
┌──────────────────┬─────────────────────────────────────┐
│ Cerca            │ Schede                              │
│                  │                                     │
│ Aspetto          │ Quando non le guardi                │
│ Finestra e Home  │ Sospendi le schede        [30 min ▾]│
│ ──               │ ─────────────────────────────────── │
│ Ricerca e comandi│ Archivia da sole                 ○● │
│ Schede           │   Dopo                    [7 giorni]│
│   Quando non…    │                                     │
│   Comportamento  │ Comportamento                       │
│ …                │ …                                   │
└──────────────────┴─────────────────────────────────────┘
```

| Categoria | Cosa contiene |
|---|---|
| Aspetto | Tema e colori, sfondo, testo e movimento, i tuoi preset, ripristino |
| Finestra e Home | Disposizione, modalità compatta, pulsanti visibili, Home |
| Ricerca e comandi | Motore, scorciatoie `!`, command center, launcher |
| Schede | Sospensione, archivio, animazione, video, gruppi |
| Siti e privacy | Cronologia e cookie, permessi dei siti, link verso le app, stili dei siti |
| Blocco annunci | Stato e aggiornamenti, liste, eccezioni, registro |
| Password | Bitwarden; password di VARCO solo se ce ne sono |
| Telefono | Collegamento, telefoni, QR |
| Estensioni | Elenco, accesso ai siti, aggiunta |
| Giochi | Rilevamento, posizione del companion |
| JARVIS | Acceso, lettura delle pagine, pannello |
| Avvio e notifiche | Area di notifica, avvio con Windows, notifiche, browser predefinito |
| Aggiornamenti e dati | Aggiornamenti, importa da un altro browser, backup, guida, informazioni |

«Sistema» sparisce: le sue 12 sezioni vanno dove uno le cerca.

- **Indice:** sotto ogni nome, lo stato in parole. La categoria aperta mostra i suoi gruppi, che seguono lo scorrimento.
- **Da sistemare:** compare in cima all'indice solo quando serve e porta alla riga giusta.
- **Riga:** nome e una frase a sinistra, controllo a destra, linea sottile tra una e l'altra. Niente riquadri.
- **Spiegazioni lunghe:** chiuse sotto «Come funziona».
- **Esiti ed errori:** scritti sotto la riga che li ha causati, non in cima alla pagina.

## 7. Ricerca

- Trova la singola impostazione e la mostra già modificabile, sotto il nome della sua categoria.
- Ignora accenti e maiuscole, accetta più parole in qualsiasi ordine e conosce i sinonimi: «cache», «dark», «zoom», «pubblicita».
- Se non trova niente accetta un errore di battitura; altrimenti propone qualche parola.

## 8. Tastiera

| Tasto | Effetto |
|---|---|
| Ctrl+F | Va alla ricerca (il fuoco è già lì quando apri la pagina) |
| ↓ dalla ricerca | Entra nell'indice, o nei risultati |
| Invio dalla ricerca | Va al primo risultato |
| ↑ ↓ nell'indice | Cambia categoria |
| Tab o → dall'indice | Va ai controlli; l'indice è una sola fermata |
| Esc | Annulla una conferma, svuota la ricerca |

Cambiare un'impostazione non sposta mai il fuoco. Una conferma aperta resta aperta finché rispondi.

## 9. Stati da disegnare

- Da sistemare: telefono, liste del blocco, aggiornamenti.
- Elenchi lunghi: 120 password, 40 siti con permessi, 25 estensioni. Elenchi vuoti.
- Workspace con un suo preset: lo dice in cima ad Aspetto, e lì si toglie.
- Ricerca senza risultati, spiegazioni aperte, conferma aperta.
- Temi scuro, chiaro e OLED; accenti chiari come Lime; testo al 130%; movimento ridotto.
- Finestra da 780 px: indice più stretto, solo nomi. Vista divisa: l'indice diventa un menu.

## 10. Mai

- Due posti per la stessa impostazione dentro questa pagina.
- Maiuscolo spaziato, aloni, riquadri dentro riquadri, strisce colorate su un lato.
- Ridisegnare tutta la pagina per un interruttore.

## 11. Come arrivarci

1. Anteprima interattiva in `design/explore/impostazioni-round-1/`.
2. **0.49.0** — la pagina nuova, con tutte le funzioni di oggi, JARVIS e gruppi di schede.
3. **0.49.1** — permessi dei siti e link verso le app: servono dati e comandi nuovi nel processo principale.

I comandi che già esistono non cambiano. I link del tour (Telefono, Importa, Privacy) e dello scudo (Blocco annunci) vanno portati alle nuove categorie. Chi aveva cambiato «Bagliore» passa al valore fisso, anche nei preset salvati.
