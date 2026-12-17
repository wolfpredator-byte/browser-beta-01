# Brief: VARCO per Android

Dominio: app
Data: 2026-12-17
Stato: deciso il 2026-12-17 (§8). Anteprima in `design/explore/android-round-1/`; nell’app dalla 0.51.0.

**L'analisi è sul codice, l'app non è stata vista girare.** Nessun telefono era collegato. L'emulatore non parte: la virtualizzazione (SVM) è spenta nel BIOS e senza accelerazione va in crash. I 20 test dell'app risultano superati.

## 1. Com'è oggi

L'app è ferma alla **0.33.0** (2 novembre): circa 3.000 righe in `mobile/`, Kotlin e viste semplici. Il PC è alla 0.50.0. Il protocollo del collegamento è lo stesso, quindi telefono e PC si parlano ancora. Le release dopo la 0.33 non contengono l'APK.

| Schermata | Cosa fa |
|---|---|
| Barra in basso | indirizzo, ricarica, numero delle schede, menu. Scorrendo l'indirizzo si cambia scheda; tenendo premuto il menu si manda la pagina al PC |
| Scrittura | scorciatoie `!`, schede aperte, «Vai», «Cerca» |
| Home | logo, orologio, data, ricerca, 12 preferiti in fila, workspace |
| Schede | griglia a due colonne con foto, workspace in alto; tenendo premuto si sposta una scheda |
| Menu | fino a 10 righe più 5 pulsanti: pagina, PC, preferiti, password, tema, motore, workspace |
| Manda al PC | scheda, finestra, «chiedi sul PC» o un workspace del PC |
| PC collegato | stato, coda, controlla, ricollega, scollega |
| Preferiti | elenco, sincronizzato col PC solo in casa |
| Password | elenco con sblocco, compilazione nelle pagine, siti esclusi |
| Temi | 16 preset e 7 tinte, solo scuri |

## 2. Cosa non va

**Difetti**
1. **«Mandata» compare prima di sapere se è arrivata.** Il messaggio guarda l'ultimo controllo riuscito, non l'invio. Se il PC si è appena spento leggi «mandata» e la scheda resta in coda in silenzio.
2. **«Controlla adesso» non dà una risposta.** Chiude il pannello, dice «Controllo il PC…» e finisce lì.
3. **Se il PC non riconosce più il telefono, la coda si cancella** e le schede in attesa si perdono.
4. **Se una pagina va in crash, si chiude tutta l'app.** Il caso «processo della pagina terminato» non è gestito.
5. **Password fuori dal tempo.** Dalla 0.46 il PC non le sincronizza più, ma l'app dice ancora che arrivano dal PC e che eliminandole spariscono anche lì. **Quelle salvate sul telefono da allora esistono solo sul telefono.**
6. **Pulsanti illeggibili con molti temi.** Testo bianco sull'accento: 1,3:1 con Lime, 1,4 con Cyber Protocol, 1,5 con Cyan Flash e Violet Dusk. Sotto 3:1 in 13 temi su 23.
7. **Il menu non scorre.** In orizzontale o con il testo grande le prime righe finiscono fuori dallo schermo.
8. **La prima pagina aperta da una scheda Home si carica due volte.**
9. **Il segreto dell'abbinamento può finire nel backup di Google**, in chiaro nel file dello stato.

**Cose che un browser fa e qui mancano**
- Tenere premuto un link o un'immagine: non succede niente di VARCO.
- Cerca nella pagina, cronologia, schede chiuse di recente, elenco dei download.
- Blocco degli annunci: sul PC c'è, qui no.
- Microfono, fotocamera e posizione: sempre negati, senza dirlo.
- Pagine in errore: quella bianca di Android, in un'altra lingua e senza «Riprova».
- I suggerimenti non guardano preferiti né pagine visitate; a campo vuoto non c'è nulla.

**Scomodo**
- Il menu mette insieme la pagina aperta, il PC e impostazioni che si cambiano una volta al mese.
- «Home» cancella la cronologia della scheda: non si torna indietro.
- Chiudere una scheda è definitivo.
- La barra occupa sempre 76 dp, anche mentre leggi.
- Il PC si vede solo da dentro un menu. Non sai cosa hai aperto là.
- Per mandare al PC qualcosa da un'altra app devi prima aprirla in VARCO.
- Solo temi scuri; il PC ha anche chiaro e OLED.
- Nessun avviso quando esce una versione nuova.

## 3. Proposte

### Interfaccia, in ordine
1. **Esito vero degli invii**: «Mando…», poi «Aperta sul PC» oppure «In coda», con il motivo.
2. **Menu corto**: solo la pagina aperta e il PC. Il resto va in una pagina Impostazioni con la ricerca.
3. **Barra che si ritira** mentre leggi.
4. **Ricerca utile anche vuota**: link copiato, preferiti, ultime pagine.
5. **Home con i preferiti a icone** e una riga «Sul PC adesso».
6. **Schede**: annulla la chiusura, trascina per chiudere, cerca tra molte schede.
7. **Aspetto**: chiaro e OLED, testo leggibile sull'accento, stessi colori del PC.
8. **Stati disegnati**: pagina non raggiungibile, PC spento, mai collegato, elenchi vuoti.

### Funzioni nuove, in ordine
1. **Condividi → «Manda al PC»** da qualunque app, senza aprire VARCO.
2. **Tenere premuto** link e immagini: apri dietro, manda al PC, copia, scarica.
3. **Cerca nella pagina, cronologia, schede chiuse.**
4. **Blocco annunci**, con interruttore per sito. Ferma le richieste verso i domini pubblicitari: meno completo di quello del PC.
5. **Sul PC adesso**: le schede aperte sul PC, da aprire sul telefono con un tocco. Solo in casa, mai quelle in incognito.
6. **File, foto e testo** tra telefono e PC, in casa.
7. **Microfono, fotocamera e posizione** con una domanda per sito.
8. **Bitwarden al posto delle password di VARCO**, dopo aver esportato quelle rimaste.
9. **Avviso di aggiornamento** dalle release di GitHub.

**Sconsigliato adesso:** ricevere le schede dal PC ad app chiusa. Senza i servizi di Google serve un processo sempre acceso, con notifica fissa e più batteria. Oggi arrivano appena apri VARCO.

### Versioni proposte
| Versione | Contenuto |
|---|---|
| **0.51.0** | Interfaccia nuova, i nove difetti, avviso di aggiornamento |
| **0.52.0** | Navigare: pressione lunga, cerca, cronologia, schede chiuse, download, blocco annunci, permessi |
| **0.53.0** | PC e telefono: Condividi → Manda al PC, «Sul PC adesso», file, foto e testo |
| **0.54.0** | Password: esportazione e passaggio a Bitwarden |

## 4. Estetica e riferimenti
Quella di VARCO su PC, già scelta: calma come F1 e le Impostazioni della 0.49. Colori presi da `lib/appearance-rules.cjs`.

## 5. Intento
- **Cosa:** un browser da telefono che fa coppia con VARCO sul PC.
- **Per chi:** l'utente, con una mano sola, spesso di passaggio tra telefono e PC.
- **Riuscita:** mandare al PC in due tocchi e sapere com'è finita; cambiare scheda in due tocchi; trovare una pagina vista ieri senza rifare la ricerca.

## 6. Guardrail
Sempre:
- comandi in basso, a portata di pollice; bersagli di almeno 44 dp
- ogni invio dice com'è finito
- contrasto di almeno 4,5:1 per i testi, in scuro, chiaro e OLED
- abbinamento, schede, workspace, preferiti e password esistenti restano dopo l'aggiornamento

Mai:
- aloni, riquadri dentro riquadri, strisce colorate su un lato, emoji come icone
- azioni che esistono solo tenendo premuto
- password cancellate senza esportazione e conferma

## 7. Vincoli per il codice
- **Stessa firma:** l'APK pubblicato usa la chiave di debug di questo PC (`~/.android/debug.keystore`, impronta `5be3a9f5…`). Se si perde, l'aggiornamento richiede di disinstallare e si perdono i dati. Va copiata in un posto sicuro.
- `state.json` si legge anche nel formato della 0.33; `versionCode` sempre crescente.
- Le aggiunte al protocollo sono facoltative nei due versi: telefono nuovo con PC vecchio, e il contrario, continuano a scambiarsi le schede.
- Per provarla senza il telefono: attivare SVM nel BIOS e «Piattaforma hypervisor Windows». La guida 0.30 citava solo la seconda.

## 8. Decisioni (2026-12-17)
1. Struttura: **A (una barra)** di base, **C (un pannello solo)** come opzione nelle Impostazioni. La B no.
2. Funzioni e ordine delle versioni: come proposti (0.51, 0.52, 0.53, 0.54).
3. Password: si passa a Bitwarden con la 0.54. Niente si cancella senza esportazione e conferma.
4. Prove sul telefono: debug wireless, chiedendo prima di installare.
