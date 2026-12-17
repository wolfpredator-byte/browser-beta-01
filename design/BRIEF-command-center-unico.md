# Brief — Un solo command center

Dominio: app
Data: 2026-12-17
Sostituisce la forma scelta in `BRIEF-command-center.md` (bacheca e anello). `BRIEF-launcher.md` resta valido, tranne per il secondo anello.
Chiude i punti F11, F12, F20 e F23 della critica di design.

## 1. Scopo
- **Oggi** lo stesso nome indica tre cose: la bacheca di F1, l'anello di F1 (opzione nelle Impostazioni) e il secondo anello del launcher. Mostrano conteggi diversi e si usano con tasti diversi.
- **Dopo** il command center è uno: stesso aspetto, stessi risultati e stessi tasti, ovunque lo apri.
- **Riuscita:** F1, 2–3 lettere, Invio. Chi lo impara dentro VARCO lo sa già usare sopra un gioco.

## 2. Decisioni prese (17 dicembre 2026)
| Tema | Scelta |
|---|---|
| Forma | Elenco a sinistra, anteprima e azioni a destra |
| Fuori da VARCO | Prima pressione: anello dei fast link. Seconda: lo stesso command center di F1 |
| Sfondo del launcher | Ombra solo dietro l'anello; in gioco nessun velo |
| Anteprima delle schede | Con l'ultima foto della pagina |

La seconda riga cambia la scelta della 0.39 («due anelli»): resta il gesto, sparisce il secondo anello.

## 3. Struttura
```
┌───────────────────────────────────────────────┐
│ Cerca, apri o crea…                       Esc │
│ Ovunque · Questo workspace · Schede · …       │
├───────────────────────┬───────────────────────┤
│ APRI SUBITO           │                       │
│ ▸ GitHub              │   anteprima           │
│   Destiny Builder     │                       │
│ SCHEDE             12 │   titolo, indirizzo   │
│   light.gg            │                       │
│   …                   │   [Vai alla scheda]   │
│ COMANDI            45 │   Affianca            │
│   Nuova scheda  Ctrl+T│   Copia il link       │
│   …                   │   Chiudi              │
└───────────────────────┴───────────────────────┘
```
- **Un pannello** al centro, in alto, di misura fissa: circa 920 × 600 px. Cresce e si restringe solo con la finestra, mai con i risultati.
- **Elenco:** righe di una sola altezza, con icona, titolo, dettaglio e scorciatoia. I titoli di sezione restano fermi in alto mentre scorri.
- **Ordine fisso delle sezioni:** Apri subito, Schede, Progetti, Fast link, Comandi, Web, JARVIS, Crea. Una sezione senza risultati sparisce, le altre non si scambiano mai di posto.
- **Scrivendo**, «Apri subito» diventa «Migliori risultati» (al massimo 3). Se il testo sembra una domanda, «Chiedi a JARVIS» entra lì: oggi è l'intera sezione JARVIS a saltare in cima.
- **Riquadro a destra:** mostra sempre il risultato selezionato. Sostituisce sia la finestrella al passaggio del mouse sia la barra delle azioni in basso.
- **Crea:** sei righe normali, non più riquadri. Senza testo, Invio apre il modulo a destra. Con il testo già scritto (`+ comprare la farina`), Invio crea subito e Tab offre «Modifica prima».

## 4. Tastiera e mouse
| Tasto | Effetto |
|---|---|
| ↑ ↓ | Risultato precedente o successivo |
| Alt+↑ ↓ | Salta di sezione |
| Invio | Azione principale |
| Tab, Maiusc+Tab | Scorre le azioni a destra |
| Ctrl+1…8 | Dove cercare |
| Ctrl+M | Mostra tutti, o meno |
| Esc | Svuota il testo; se è vuoto, chiude |

- Il fuoco resta sempre nella casella di ricerca: si scrive di fila.
- Il mouse seleziona solo dopo essersi mosso davvero. Un clic esegue l'azione principale.
- Restano dalla 0.47: prefissi e loro legenda, testo ritrovato dopo un clic fuori, ruoli e annunci per i lettori di schermo.

## 5. Anteprima per tipo
| Risultato | Cosa mostra |
|---|---|
| Scheda, sito | Ultima foto della pagina, titolo, indirizzo, workspace |
| Progetto | Ramo, ultime 5 modifiche, cartella |
| Server | Stato e ultime righe del registro |
| File, cartella | Prime righe, oppure contenuto |
| Comando | Cosa fa e la sua scorciatoia |
| Crea, JARVIS | Il modulo o la domanda |

**Rischio principale.** La foto di una scheda nascosta spesso non arriva (verificato nella 0.47.7). Deciso: VARCO conserva in memoria l'ultima foto quando lasci una scheda, mai su disco e mai in incognito. Se non c'è, il riquadro mostra icona, titolo e indirizzo in una forma compiuta, non un riquadro vuoto.

## 6. Dentro e fuori VARCO
- **Dentro (F1, Ctrl+Maiusc+P):** sopra la pagina sfocata, come oggi.
- **Fuori (seconda pressione):** stesso pannello, sopra desktop o gioco, senza velo. Fondo più pieno, perché dietro non c'è niente di sfocato.
- **Quale finestra:** lavora su quella di VARCO usata per ultima e lo scrive in piccolo («in Personale»).
- **Azioni che aprono qualcosa in VARCO** portano VARCO in primo piano. Le altre (copia, nota, media) ti lasciano dove sei.
- **VARCO senza finestre:** una riga lo spiega e il pulsante «Apri VARCO».

## 7. Launcher
- **Velo (F23):** via dallo schermo intero. Sul desktop un'ombra morbida larga poco più dell'anello; in gioco niente, e i settori diventano più pieni per restare leggibili.
- Un clic fuori dall'anello continua a chiuderlo e non arriva al programma sotto.
- **Colori (F12):** il colore del profilo resta solo come pallino accanto al nome. Selezione, arco e pulsanti usano l'accento del tema.
- **Nomi (F11):** «Launcher» è l'anello, «Command center» è il pannello. «Palette dei comandi» sparisce da pulsanti, Impostazioni e tour.

## 8. Stati da disegnare
- Vuoto; 1 risultato; 100+ schede; titoli lunghissimi; niente in VARCO.
- Anteprima in arrivo, assente, scheda addormentata.
- JARVIS spento; azione non disponibile (con il motivo).
- Finestra stretta (780 px): il riquadro a destra sparisce e le azioni passano in una riga sotto l'elenco.
- Temi scuro, chiaro e OLED; movimento ridotto.

## 9. Mai
- Colonne che si rimescolano, riquadri dentro riquadri, aloni luminosi.
- Due forme tra cui scegliere nelle Impostazioni: l'opzione Bacheca/Anello sparisce, e chi usava l'anello passa al pannello.
- Toccare l'anello dei fast link, i profili o i media oltre a quanto scritto nel punto 7.

## 10. Come arrivarci
1. **Anteprima interattiva** in `design/explore/`, da provare prima di scrivere codice in VARCO.
2. **0.47.8** — launcher: velo e colori (F12, F23). Piccola e indipendente.
3. **0.48.0** — il nuovo command center dentro VARCO, via bacheca e anello di F1 (F20).
4. **0.48.1** — lo stesso pannello dalla scorciatoia del launcher, via il secondo anello, nomi unici (F11).

Il motore (`command-center-rules.js`, `lib/command-center.cjs`) resta. Cambiano il disegno in `command-center.js` e `.css`, e la parte «cc» di `launcher.js`. Il pannello va scritto una volta sola e usato in entrambe le finestre: due copie tornerebbero a divergere.

## 11. Ancora da decidere
Niente.
