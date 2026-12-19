# Brief — Home, da capo

Dominio: app
Data: 2026-12-19
Stato: direzione A scelta il 2026-12-19. Round 2 in anteprima (`design/explore/home-round-2/`), **in attesa del via libera al codice.** Nessun codice di VARCO toccato.

## 1. Cosa mostra oggi (0.56.0)

Provato in una copia di VARCO con due profili di prova (appena installato; molti dati: 5 workspace, 12 preferiti, cronologia, note, una sessione salvata), finestra 1280×800 e 820×700, temi scuro, chiaro e OLED.

Dall'alto in basso:

| Parte | Cosa c'è | Dove sta il codice |
|---|---|---|
| Logo e motto | Logo 3D grande, «V A R C O» spaziato, «YOUR SPACE. BEYOND THE WEB.» (sfera di JARVIS al posto del logo quando è collegato) | `index.html` `.hero`, `style.css` |
| Ricerca | «Cerca sul web o nei tuoi progetti…», suggerimenti dal motore web (`suggest-rules.js`, modo `home`) | `ui/address.js`, `ui/base.js` |
| Personalizza la Home | Modalità modifica: sposta, togli, aggiungi widget | `ui/home.js` |
| Widget (fino a 16, in griglia di 3) | Orologio, Meteo, Note veloci, Preferiti e più visitati, Schede recenti (+ chiuse), Pagina web (ridimensionabile) | `lib/home-widgets(-rules).cjs` |
| Riquadri «di sempre» (anche loro widget) | Link rapidi (= fast link, Alt+1…9), Progetti, Accesso rapido (4 cartelle di Windows), JARVIS, Workspace attivo | `index.html` `#homeBuiltinStore`, `ui/frame.js`, `ui/appearance.js` |
| Workspace attivo | Nome, cartella, 6 pulsanti (Collega cartella, Apri cartella, Risorsa web, Progetto, Salva/Ripristina disposizione), Risorse salvate, Preferiti | `ui/frame.js` |
| Sfondo | Immagine del tema sfocata + tre aloni colorati animati (`home-aurora`) | `style.css` |

**VARCO sa fare, la Home non lo fa vedere:** command center (F1), launcher fuori da VARCO (Ctrl+Shift+Spazio), le scorciatoie Alt+1…9 dei fast link (ci sono ma non si vedono), pagina del progetto con server di sviluppo e board, pagina del gioco e companion, sessioni salvate, note del workspace, telefono abbinato e cose arrivate dal telefono, download in corso, pannelli web, vista divisa, giro guidato.

## 2. Perché sembra blanda

1. **Il primo schermo è quasi tutto marchio.** A 1280×800 logo, scritta, motto e ricerca occupano 470 dei 685 px della pagina: sotto si vede solo il bordo dei primi riquadri. Niente di tuo prima di scorrere.
2. **È uguale in ogni workspace.** In «Destiny Builder», che ha una cartella di progetto, la prima cosa è un orologio. La pagina del progetto, il server e la board non compaiono.
3. **Promette e non mantiene.** Il campo dice «o nei tuoi progetti», ma dalla 0.41 la ricerca della Home suggerisce solo il web (scelta giusta, testo sbagliato).
4. **Riquadri grandi per poco.** JARVIS spento: 215 px per una frase. «Accesso rapido»: Download, Documenti, Immagini, Desktop, uguali per tutti (e con icone sbagliate: Immagini ha la freccia «apri fuori», Desktop l'icona del workspace).
5. **Le cose forti non si vedono.** Chi apre la Home non scopre F1, il launcher, Alt+1…9, il telefono.

## 3. Perché sembra incasinata

6. **Gli stessi siti fino a quattro volte:** Preferiti (widget), Più visitati (quasi sempre gli stessi), Link rapidi, colonna Preferiti nel Workspace attivo.
7. **Lunghissima.** Con molti dati la Home è alta 2.330 px (3,4 schermate); a 820 px di larghezza 3.290 px (5,6 schermate).
8. **Due linguaggi.** I widget hanno il titolo in maiuscolo grigio con una lineetta («OROLOGIO E DATA»); i riquadri di sempre un'icona e il titolo normale («Link rapidi»).
9. **Doppioni con la cornice.** L'orologio c'è già in basso a destra; nome del workspace e preferiti ci sono già nella barra laterale.
10. **«Progetti» senza progetti elenca i workspace:** in un VARCO nuovo «Personale» compare sotto «Progetti».
11. **Il pezzo più grande è un pannello di controllo:** Workspace attivo, con 6 pulsanti e la lista dei preferiti, arriva a 700 px ed è in fondo.
12. **Contro lo stile deciso:** aloni colorati animati dietro la pagina, vetro sfocato su ogni riquadro, logo con alone, riquadri che si alzano al passaggio del mouse.

## 4. Difetti trovati

- **D1.** «Ripristina disposizione» si vede anche senza una disposizione salvata: il pulsante ha `hidden`, ma `.actions button` lo rimette a `display:flex`. Misurato nella copia di prova.
- **D2.** Tema chiaro: «VARCO» scritto scuro sopra il cielo scuro dello sfondo; il motto si legge solo grazie a una pillola chiara.
- **D3.** Ricerca: il testo del campo promette i progetti (punto 3).

## 5. Tre direzioni (anteprima `home-round-1/`)

Uguale nelle tre: ricerca solo web con il testo giusto; un solo accento; un livello di superfici, niente aloni; scrivendo sulla Home si finisce nella ricerca; Alt+1…9 visibili sui fast link; F11 compatta.

| | A · Riprendi (consigliata) | B · Calma | C · Plancia |
|---|---|---|---|
| Idea | La Home è il punto di partenza **di questo workspace** | Ricerca e fast link, il resto è a un tasto | Tutto VARCO in zone fisse |
| In cima | Nome del workspace, ricerca, fast link | Ricerca grande al centro | Ricerca e tutti i workspace come schede |
| Poi | Riprendi (schede aperte e chiuse da poco) · a destra progetto, note, sessioni | 3 schede da riprendere, cosa è arrivato dal telefono | Web · Lavoro · Telefono e file · JARVIS e giochi |
| Le altre funzioni | Riga «Anche in VARCO»: telefono, download, JARVIS, giochi, F1, launcher, con lo stato vero | Una riga di tasti: F1, Alt+1…9, launcher | Ogni zona ha il suo stato e, se vuota, spiega cosa fa |
| Densità | Media: 1,5–1,8 schermate con molti dati | Bassa: una schermata | Alta: ~2 schermate |
| Appena installato | «Per cominciare» in 4 passi + giro guidato | Una frase | Zone vuote che spiegano |
| Rischio | Va pensata per tipo di workspace | Mostra poco del potenziale | Diventa di nuovo un cruscotto |

**Perché consiglio A:** risponde a «blanda» (cose tue e del workspace subito, stato vero di telefono, progetto, download) e a «incasinata» (un foglio solo, ogni sito una volta, nessun doppione con la cornice). Le funzioni forti si scoprono in una riga, senza un riquadro ciascuna.

## 6. Dove va quello che c'è oggi (con A)

| Oggi | Con A |
|---|---|
| Logo, scritta, motto | Via dalla Home (il logo resta nella barra in alto) — **da decidere** |
| Ricerca | Resta, testo corretto |
| Link rapidi | Fast link, stesso elenco, Alt+n visibili |
| Preferiti e più visitati | Via: i preferiti sono nel pannello Preferiti e in F1 — **da decidere** |
| Schede recenti e chiuse | Riprendi |
| Progetti | Il progetto del workspace attivo; gli altri dalla barra laterale; «Apri in una nuova finestra» resta in F1 |
| Accesso rapido (cartelle) | Via: le cartelle sono nel launcher — **da decidere** |
| JARVIS | Una riga con lo stato in «Anche in VARCO» |
| Workspace attivo | Pulsanti in un menu «Workspace» nell'intestazione; risorse salvate a destra se ci sono; salva/ripristina disposizione in F1 (c'è già) |
| Orologio | Via (doppione), ma utile in compatta dove la barra in basso sparisce — **da decidere** |
| Meteo, Note veloci, Pagina web | Restano come widget facoltativi in fondo — **da decidere** se Note veloci si fonde con le note del workspace |
| Animazioni | Via gli aloni e il sollevamento; entrata breve, spenta con «riduci movimento» |

## 7. Decisioni che spettano all'utente

1. Direzione: A, B, C o un misto.
2. Cosa conta di più all'apertura: riprendere il lavoro, cercare, oppure vedere lo stato (telefono, progetto, download)?
3. Densità: una schermata o si può scorrere?
4. Cosa togliere: logo e motto, Preferiti/Più visitati, cartelle di Windows, orologio, widget.
5. Note veloci (una per tutti) e note del workspace: due cose o una?

## 8. Riuscita

All'apertura, senza scorrere: cercare, aprire un fast link, riprendere una scheda. Tutto da tastiera (scrivi → ricerca, Alt+1…9, Tab in ordine). Leggibile nei 23 temi per i tre modi. Nessun salto della pagina quando cambia qualcosa.

**Misurato nell'anteprima:** testo secondario almeno 4,78:1 (scuro), 4,95:1 (chiaro), 6,14:1 (OLED) su tutti i 23 temi. Il colore d'accento come testo non regge (lime sul chiaro 1,03:1): nell'anteprima i link sono testo pieno sottolineato e l'accento resta su pulsante principale, bordo di fuoco e pallini di stato.

## 9. Decisioni prese (19 dicembre 2026) e round 2

| Tema | Scelta dell'utente |
|---|---|
| Direzione | A · Riprendi |
| Logo, nome e motto | **Restano:** sono l'identità di VARCO. Nel round 2 in tre misure (grandi come oggi, medi di partenza, in una riga) più «nascosti» |
| Personalizzazione | Si sceglie **quanti elementi** mostra ogni sezione, per evitare liste lunghe. Non si perde niente di quella di oggi: si potenzia |

**Come lo fa il round 2 (proposta):**
- La Home è fatta di **sezioni**: Fast link, Riprendi, Progetto, Note del workspace, Sessioni salvate, Risorse salvate, Anche in VARCO, e quelle di oggi che partono spente: Preferiti, Più visitati, Cartelle di Windows, Orologio, Meteo, Note veloci, Pagina web.
- **Personalizza** apre un pannello a destra; la Home si stringe e mostra subito ogni modifica. Per ogni sezione: accesa o spenta, quanti elementi (es. Fast link 6/9/12/tutti, Riprendi 3/5/8 aperte e 0/2/4 chiuse, Note 3/5/tutte le righe), su e giù per l'ordine. «Torna come all'inizio» rimette tutto.
- Le sezioni larghe (fast link, preferiti, «Anche in VARCO», pagina web) occupano tutta la riga; le altre si affiancano a due a due e riempiono i buchi da sole.
- Una sezione senza niente da mostrare non compare (Progetto senza cartella, Sessioni se non ce ne sono).
- Spostando una sezione il fuoco resta sul pulsante e la Home non salta: provato nell'anteprima.

**Da decidere ancora (con il via libera):**
1. La Home è **una per tutti i workspace** (come oggi) o ogni workspace ha la sua?
2. Nei widget di oggi puoi avere più Note veloci e più Pagine web: restano multipli (consigliato) o uno ciascuno?
3. Logo: nel tema chiaro il logo è un quadrato scuro (succede già oggi). Va bene com'è o serve un logo chiaro?

**Rilasci proposti:**
- **0.57.0 (fatta):** tutto in una versione, come vuole la regola «ogni richiesta ha la sua versione»: Home nuova a sezioni, logo in quattro misure, Personalizza con il pannello e «quanti elementi», migrazione dalla 0.56, via aloni e sollevamento, testo della ricerca corretto, D1 e D2 sistemati.
- **Punti aperti decisi con le proposte del brief:** una Home sola per tutti i workspace; widget multipli (più note veloci, più pagine web); logo lasciato com'è (con la maschera di prima).
