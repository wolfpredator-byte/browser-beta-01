# VARCO — Guida delle beta

Un solo documento per tutte le versioni: la più recente è in cima. Le guide più vecchie sono in `docs/guide-vecchie/`: fino alla 0.36 nei file `BETA_X_Y_GUIDA.md`, dalla 0.37 alla 0.39 in `GUIDA_0.37-0.39.md`.

---

## Beta 0.57.0 — Home nuova: un foglio solo, sezioni a scelta

Installer PC: `dist\VARCO Setup 0.57.0.exe`. Solo PC: l'app Android non cambia.

### Cosa cambia
- **La Home è un foglio solo** sopra lo sfondo, con un solo colore d'accento: niente aloni animati, niente riquadri dentro riquadri, gli stessi siti non compaiono più tre o quattro volte.
- **Logo, nome e motto restano.** In Personalizza (o Impostazioni → Finestra → Home) scegli quanto grandi: «Grandi» come prima, «Medi» (di partenza), «In una riga» o «Nascosti».
- **Sezioni**, ognuna accesa o spenta, nell'ordine che vuoi:
  - **Fast link**: i link del workspace, con Alt+1…9 e la × per toglierli (da tastiera: Canc). «Aggiungi» apre il campo sul posto. Se sono più di quanti ne mostri, «+N Tutti» li apre lì.
  - **Riprendi**: le schede aperte di questo workspace, dalla più recente, e quelle chiuse da poco con «chiusa X fa». In un profilo vuoto al suo posto c'è «Per cominciare» (importa i preferiti, collega una cartella, abbina il telefono, prova F1, il tour).
  - **Progetto**: solo nei workspace con una cartella. Comandi di avvio con lo stato, «Pagina del progetto», «Apri il sito», «Cartella».
  - **Note** del workspace (le prime righe), **Sessioni salvate** (un clic le riapre), **Risorse salvate**.
  - **Anche in VARCO**: telefono, download in corso, JARVIS, giochi, command center (F1) e launcher, ognuno col suo stato vero.
  - **Preferiti**, **Più visitati** e **Cartelle** di Windows: ci sono ancora, spente nella Home nuova e accese se le avevi.
- **Quanti elementi**: per ogni sezione scegli quanti ne mostra (per esempio Riprendi 3, 5 o 8 schede e 0, 2 o 4 chiuse; Fast link 6, 9, 12 o tutti). Niente più liste lunghe.
- **Personalizza** apre un pannello a destra e la Home mostra subito ogni modifica: accendi/spegni, quanti, Su/Giù, «Aggiungi un widget», «Torna come all'inizio» (chiede conferma). Esc lo chiude. Il fuoco resta sul controllo che stavi usando.
- **Widget di prima**: orologio, meteo, note veloci, pagina web (si allarga e allunga dall'angolo). Se ne possono avere più di uno.
- **Riga del workspace** sotto la ricerca: nome, tipo, schede aperte. «Workspace» apre le azioni che prima stavano nel riquadro «Workspace attivo» (cartella, risorsa web, Pannello Progetto, Salva disposizione).
- **Scrivere sulla Home** porta nella casella di ricerca. La ricerca ora dice quello che fa: «Cerca sul web o scrivi un indirizzo».
- **Aggiornando** non si perde niente: i widget restano, le sezioni che avevi tolto restano spente. Una Home sola per tutti i workspace, come prima.
- **Corretto:** «Ripristina disposizione» si vedeva anche quando non serviva; nel tema chiaro la scritta VARCO era scura sopra il cielo scuro.

### Test da fare
- [ ] **T509**: aggiorna dalla 0.56: la Home ha i tuoi fast link, i widget di prima (orologio, meteo, note veloci con il loro testo) e niente sezioni doppie.
- [ ] **T510**: Personalizza → «Logo, nome e motto»: prova le quattro misure. Con «Grandi» la Home d'apertura somiglia a prima.
- [ ] **T511**: Personalizza → Riprendi → 3 schede: la Home ne mostra 3. Spegni «Note del workspace»: sparisce. «Su»/«Giù» spostano le sezioni. Il pannello non salta e il fuoco resta dov'era.
- [ ] **T512**: in un workspace con una cartella collegata e un comando di avvio: la sezione Progetto mostra il comando acceso/fermo e «Pagina del progetto» la apre.
- [ ] **T513**: «Anche in VARCO» → Telefono apre le Impostazioni del telefono, Command center apre F1, Launcher apre l'anello.
- [ ] **T514**: solo tastiera: Tab dalla ricerca passa per Workspace, Personalizza, i fast link (Canc ne toglie uno), le sezioni. Esc chiude Personalizza. Scrivere una lettera sulla Home la mette nella ricerca.
- [ ] **T515**: temi scuro, chiaro e OLED, e la finestra stretta: tutto si legge. Con F11 (compatta) la Home resta usabile.
- [ ] **T516**: «Torna come all'inizio» chiede conferma; confermando torna la Home di partenza (i widget si tolgono).

**Stato:**
- Prove fatte sul PC, in una copia di VARCO con profili di prova (mai sul profilo vero):
  - passano le 311 prove (3 nuove per sezioni, migrazione dalla 0.56 e misure del logo);
  - profilo nuovo e profilo con molti dati migrato dalla 0.56: sezioni giuste, nessuna doppia, widget tenuti;
  - Personalizza da tastiera: apri, cambia quanti, spegni, Su/Giù, misura del logo, «Torna come all'inizio» in due passi, Esc; il fuoco resta sul controllo;
  - fast link: aggiunto dal campo, tolto con Canc; sessione salvata riaperta; F1 aperto da «Anche in VARCO»;
  - contrasto misurato del testo secondario sul foglio: almeno 6,3:1 nel tema scuro, 5:1 nel chiaro, 6,6:1 in OLED;
  - finestra stretta (820 px), con e senza Personalizza, e modalità compatta.
- **Non provati:**
  - il VARCO vero con i tuoi dati (solo profili di prova);
  - un comando di avvio acceso nella sezione Progetto (il progetto di prova non ne aveva);
  - telefono abbinato e un gioco in corso in «Anche in VARCO»;
  - il meteo con una città (serve la rete) e il widget pagina web con un sito vero;
  - i 23 preset uno per uno: provati solo scuro, chiaro e OLED col tema di partenza.

---

## Beta 0.56.0 — File di ogni tipo sul telefono, visore 3D con più strumenti

APK: `dist\VARCO-Android-0.56.0.apk`, da installare **sopra** la versione che hai senza disinstallarla.
Installer PC: `dist\VARCO Setup 0.56.0.exe`.

### Cosa cambia
- **Sul telefono VARCO apre i file**, con lo stesso visualizzatore del PC messo dentro l'app. Apre:
  - PDF e immagini;
  - video e audio;
  - documenti Word, fogli Excel, presentazioni PowerPoint;
  - Markdown, CSV e JSON, codice e testo;
  - archivi ZIP, font e modelli 3D.

  Per i PDF le pagine le disegna Android, perché il browser del telefono non ha un lettore PDF. Gli altri tipi mostrano i primi byte.
- **Da dove si aprono:**
  - Menu → «Apri un file…», per qualunque file del telefono;
  - i download, toccandoli o con «Apri» dopo che sono arrivati;
  - i file mandati dal PC;
  - «Apri con» di ogni app, dove adesso compare VARCO.
- **Nella barra del visualizzatore:** Condividi e «Apri con un'altra app». Nei Download, tenendo premuto, resta «Apri con un'altra app». Nessun file lascia il telefono: la pagina arriva da dentro l'app.
- **Visore 3D, sul PC e sul telefono.** Prima si poteva solo ruotare; adesso c'è il pannello «Strumenti». Sul telefono sale dal basso.
  - **Vista:** 3D, fronte, lato, sopra, «Gira da solo». «Inquadra» rimette la vista di partenza.
  - **Aspetto:** materiali, argilla, fil di ferro, raggi X. Luce Studio, Sole o Morbida; sfondo scuro o chiaro; griglia e assi.
  - **Misure:** l'ingombro (larghezza × altezza × profondità) nell'unità del file. glTF in metri e STL in millimetri si sanno già; per gli altri si sceglie. Si può misurare fra due punti cliccati sul modello.
  - **Sezione:** taglia il modello lungo X, Y o Z per guardare dentro.
  - **Esploso:** allontana le parti dal centro.
  - **Parti:** elenco con mostra/nascondi, «Mostra solo questa». Clic su una parte nel modello per sceglierla.
  - **Animazioni:** riproduci e pausa, scegli l'animazione, velocità, barra del tempo (glTF, FBX, Collada).
  - **Informazioni e foto:** triangoli, vertici, materiali, texture, ossa. «Foto» salva un PNG di quello che vedi (sul telefono in Download/VARCO).
  - **Formati nuovi:** STL, PLY, 3MF, Collada (.dae). Gli OBJ prendono i colori dal .mtl accanto.
- **Corretto sul PC:** i glTF con i dati dentro il file, e le texture di alcuni GLB, non si aprivano.

### Test da fare
- [ ] **T504** (telefono): Menu → «Apri un file…», scegli un PDF di più pagine: si vede, e allargando con due dita si ingrandisce.
- [ ] **T505** (telefono): da un'altra app (es. Gmail o File), «Apri con» → VARCO su una foto, un documento Word e un video. Il video si sposta avanti e indietro.
- [ ] **T506** (telefono): scarica un file da un sito, poi «Apri» nell'avviso: si apre in VARCO.
- [ ] **T507** (PC): apri un modello 3D (glb, fbx, obj o stl) e prova Strumenti: viste, argilla, sezione, esploso, parti, misura fra due punti, Foto.
- [ ] **T508** (telefono): lo stesso modello sul telefono: si ruota col dito, il pannello sale dal basso, «Foto» salva in Download/VARCO.

**Stato:**
- **Non provata sul telefono.**
- Prove fatte sul PC:
  - Android: passano le 16 prove sulle schermate dell'app. Quella nuova controlla la barra del visualizzatore, che la pagina riceva solo il file scelto (anche a pezzi, per i video) e che la foto finisca in Download/VARCO. Le regole dei tipi di file sono le stesse del PC.
  - PC: passano le 308 prove.
  - Visualizzatore: provato in un browser con modelli di prova (OBJ con .mtl, STL in millimetri, glTF con animazione), anche in formato telefono.
- **Non provati:**
  - PDF veri disegnati da Android: nelle prove le pagine erano immagini finte;
  - video sul telefono;
  - «Apri con» dalle altre app;
  - VARCO vero sul PC (il visualizzatore è stato provato fuori da VARCO).
- **Limiti:** sul telefono un file aperto da un'altra app arriva da solo. Un glTF con il suo .bin a parte, o un OBJ col suo .mtl, non trovano i file vicini: i GLB sì.

---

## Beta 0.55.0 — VARCO per Android: incognito e workspace con password

APK: `dist\VARCO-Android-0.55.0.apk`, da installare **sopra** la versione che hai senza disinstallarla.
Installer PC: `dist\VARCO Setup 0.55.0.exe`. Sul PC cambia solo il numero di versione.

### Cosa cambia
- **Incognito** (Menu → «Scheda in incognito»):
  - VARCO non ricorda pagine, ricerche, schede aperte o chiuse. Le schede in incognito non si salvano e non compaiono nei suggerimenti delle schede normali.
  - Cookie, cache e dati dei siti stanno in un profilo a parte, cancellato quando chiudi l'ultima scheda in incognito (o «Chiudi l’incognito» dal menu) e a ogni avvio. Serve Android System WebView aggiornato; se è troppo vecchio, la Home in incognito lo dice.
  - Nelle Schede l'incognito è un workspace con il suo cappello. Tenendolo premuto lo chiudi.
  - I link aperti da altre app e le schede dal PC non finiscono in incognito.
  - Nelle app recenti l'anteprima di VARCO resta vuota (Android 13 e più nuovi).
- **Workspace con password:**
  - Tieni premuto un workspace → «Proteggi con una password». Puoi anche aprirlo con l'impronta o il volto, mai col PIN del telefono.
  - Quando VARCO va in secondo piano, il workspace si richiude. Se eri dentro, al ritorno sei nel primo libero e un avviso offre «Apri».
  - Finché è chiuso le sue schede non si vedono: il chip ha il lucchetto, senza il numero delle schede. Le sue pagine non vanno nella cronologia né fra le schede chiuse.
  - VARCO salva solo un'impronta della password, mai la password.
  - Dopo 5 tentativi sbagliati si aspetta: 30 secondi, poi di più, fino a 5 minuti.
  - Se dimentichi la password, si può solo eliminare il workspace con le sue schede.
  - Deve restare almeno un workspace senza password.

### Test da fare
- [ ] **T498**: Menu → «Scheda in incognito», accedi a un sito (es. la posta). In una scheda normale lo stesso sito non è collegato.
- [ ] **T499**: chiudi l'ultima scheda in incognito e riaprine una: il sito chiede di nuovo l'accesso. Le pagine non sono nella Cronologia.
- [ ] **T500**: proteggi un workspace con una password, esci da VARCO e rientra: è chiuso e i suoi siti non compaiono scrivendo nella barra.
- [ ] **T501**: accendi «Anche con l’impronta»: il workspace si apre con il dito.
- [ ] **T502**: sbaglia la password 5 volte: devi aspettare.
- [ ] **T503**: apri le app recenti mentre sei in incognito o in un workspace protetto: l'anteprima non mostra la pagina.

**Stato:**
- Provata sul telefono il 18 dicembre 2026: funziona tutto. Prima, sul PC con Robolectric: passano tutte le 15 prove. Fra queste: l'incognito non finisce in `state.json`, in cronologia né fra le schede chiuse, e con l'ultima scheda torni dove eri. Per la password: troppo corta, sbagliata, attesa dopo i tentativi, chiusura in secondo piano, riavvio (resta l'impronta, si riparte chiusi), password dimenticata.
- Sul telefono: cookie separati, impronta e anteprima nelle app recenti ok.
- **Limiti:** gli indirizzi delle schede dei workspace protetti sono salvati nella cartella privata dell'app, non cifrati: la password ferma chi usa il telefono, non chi ne copia la memoria. I download in incognito restano in Download.

---

## Beta 0.54.0 — VARCO per Android: le password passano a Bitwarden

APK: `dist\VARCO-Android-0.54.0.apk`, da installare **sopra** la 0.53 senza disinstallarla.
Installer PC: `dist\VARCO Setup 0.54.0.exe`. Sul PC cambia solo il numero di versione.

### Cosa cambia
- **Come sul PC, le password le tiene Bitwarden.** VARCO non salva più password nuove. Dopo un accesso con una password nuova, una volta per sito, avvisa che le salva Bitwarden.
- **Le password già salvate sul telefono restano in sola lettura**: si compilano e si copiano come prima, finché non le cancelli tu.
- **Menu → Password**, in alto:
  - «Installa Bitwarden» porta al Play Store; se l’app c’è già diventa «Apri Bitwarden».
  - «Vault web» si apre in un altro browser e non in VARCO, così i cookie di Bitwarden non restano qui.
- **Esporta per Bitwarden…**: dopo lo sblocco del telefono, Android ti chiede dove salvare il file CSV. È lo stesso formato del PC; nel Vault web lo importi da Strumenti → Importa dati → «Bitwarden (csv)». Il file contiene le password in chiaro: eliminalo dopo.
- **Cancella da VARCO…** compare solo dopo l’esportazione e chiede conferma. Le password cancellate non si possono recuperare.

### Test da fare
- [ ] **T493**: Menu → Password → «Esporta per Bitwarden…», sblocca e salva il file (es. in Download).
- [ ] **T494**: importa il file nel Vault web di Bitwarden (dal PC o dal telefono) e controlla che ci siano tutte, con sito, nome utente e password giusti.
- [ ] **T495**: installa Bitwarden, accedi, e nelle sue impostazioni accendi la compilazione automatica. Su un sito in VARCO tocca il campo della password: Bitwarden si propone?
- [ ] **T496**: solo quando T494 e T495 vanno bene: «Cancella da VARCO…» → «Cancella tutte». Poi elimina il file CSV.
- [ ] **T497**: accedi a un sito nuovo: VARCO non propone di salvare la password e ricorda Bitwarden.

**Stato:**
- **Non provata su un telefono vero.** Provata sul PC con Robolectric: passano tutte le 14 prove. Fra queste: il file esportato è identico a quello del PC, virgole e virgolette comprese; senza esportazione «Cancella» non c’è; dopo la conferma non resta nessuna password; la data dell’esportazione resta dopo un riavvio; una password nuova non viene salvata.
- **Non provati:** lo sblocco con l’impronta, la scelta del posto del file, l’importazione vera in Bitwarden, e soprattutto se la compilazione automatica di Bitwarden funziona dentro VARCO (la pagina web di VARCO usa il sistema di Android: dovrebbe, ma va visto, T495).
- **Prima di T496 tieni il file CSV finché non hai controllato in Bitwarden**: è l’unica copia delle password salvate sul telefono dopo la 0.46.

---

## Beta 0.53.0 — telefono e PC: Condividi, appunti, file, «Sul PC adesso», tema uguale

APK: `dist\VARCO-Android-0.53.0.apk`, da installare **sopra** la versione che hai senza disinstallarla.
Installer PC: `dist\VARCO Setup 0.53.0.exe`. **Serve anche sul PC**: senza la 0.53 il PC non riceve testo e file e non mostra le sue schede al telefono.

### Cosa cambia
- **«Manda al PC» dal Condividi di qualunque app** (YouTube, Galleria, Note…). I link arrivano come le schede, anche via internet o in coda. Testo, foto e file passano solo sulla Wi-Fi di casa. Un pannellino in basso mostra l’avanzamento e com’è andata.
- **Testo dal telefono:** compare negli avvisi del PC con «Copia». Lo mandi dal Condividi, oppure da Il tuo PC → «Gli appunti».
- **Foto e file dal telefono** (fino a 200 MB ciascuno): finiscono in `Download\VARCO dal telefono`, con «Apri» e «Mostra». Un file con lo stesso nome non sovrascrive mai: diventa `foto (1).jpg`.
- **Dal PC al telefono:** Impostazioni → Telefono, accanto al telefono, «Manda gli appunti» e «Manda un file…». Sul telefono arriva un avviso con «Copia» o «Scarica». I file vanno in `Download/VARCO`. Le offerte di file valgono finché VARCO resta aperto sul PC.
- **«Sul PC adesso»:** in Home le prime tre schede aperte sul PC, nella pagina Il tuo PC tutte; toccandone una si apre sul telefono. Funziona solo in casa. Le schede in incognito e le pagine di Bitwarden non compaiono mai.
- **«Uguale al PC»** (Impostazioni → Aspetto): tema e modalità del telefono seguono quelli del PC. Se scegli a mano un tema o una modalità, si spegne.

### Test da fare
- [ ] **T485**: da YouTube, Condividi → «Manda al PC»: il video si apre sul PC.
- [ ] **T486**: dalla Galleria condividi due foto → «Manda al PC»: sono in `Download\VARCO dal telefono`, intere.
- [ ] **T487**: copia un testo sul telefono, Il tuo PC → «Gli appunti»: sul PC «Copia» lo mette negli appunti.
- [ ] **T488**: sul PC, Impostazioni → Telefono → «Manda un file…» con un PDF; sul telefono «Scarica», poi «Apri».
- [ ] **T489**: sul PC «Manda gli appunti»; sul telefono «Copia» e incolla in un’altra app.
- [ ] **T490**: apri una finestra in incognito sul PC: la sua scheda non compare in «Sul PC adesso»; una scheda normale nuova sì, dopo pochi secondi.
- [ ] **T491**: accendi «Uguale al PC», cambia tema e modalità sul PC: il telefono li segue.
- [ ] **T492**: con il telefono fuori dalla Wi-Fi di casa prova a mandare una foto: dice che passa solo in casa; un link invece parte.

**Stato:**
- **Provata sul telefono il 18 dicembre 2026: funziona tutto.** Prima era stata provata sul PC con Robolectric (codice vero dell’app) collegato al codice vero del PC (`lib/link.cjs`) con Electron finto. Passano tutte le 13 prove, fra cui: un file di 3 pezzi dal telefono al PC e uno dal PC al telefono, identici byte per byte; il secondo file con lo stesso nome; testo nei due sensi; schede del PC senza incognito; tema che segue il PC anche dopo un riavvio; Condividi con link, testo, due file, PC spento e PC non collegato.
- **Non provati:** il Condividi vero di Android (quali app mostrano «Manda al PC»), il salvataggio vero in `Download/VARCO` (MediaStore), file grandi su una Wi-Fi vera, il PC vero con i suoi avvisi.
- **Limiti:** testo e file non passano da internet (sarebbero troppo grandi per ntfy). Ciò che il PC manda arriva quando VARCO è aperto sul telefono in casa. Se dal PC mandi un tema che il telefono non ha, il telefono prende solo la modalità.

---

## Beta 0.52.0 — VARCO per Android: navigare meglio

APK: `dist\VARCO-Android-0.52.0.apk`, da installare **sopra** la versione che hai (0.33 o 0.51) senza disinstallarla.
Installer PC: `dist\VARCO Setup 0.52.0.exe`. Sul PC cambia solo il numero di versione.

### Cosa cambia
- **Tenere premuto un link o un’immagine:** apri in una scheda dietro, manda al PC, copia, condividi, scarica l’immagine.
- **Trova nella pagina** (menu): una barra in basso con «2 di 4» e le frecce.
- **Cronologia** (menu): pagine divise per giorno, con ricerca. Togli una pagina, un sito intero, l’ultima ora, oggi o tutto. Sta solo sul telefono e non va nel backup di Google.
- **La ricerca suggerisce le pagine già viste**, anche a campo vuoto.
- **Schede chiuse di recente:** pulsante in alto nella griglia delle schede, o dalla Cronologia. Le ultime cinque tornano anche con la loro cronologia Indietro.
- **Download** (menu): elenco con avanzamento. Puoi aprire, togliere dall’elenco o eliminare il file. Un avviso dice quando un download è finito.
- **Blocco di annunci e tracker:** usa le stesse liste del PC, ma solo le regole per dominio. Si spegne per un sito dal menu. Le liste (circa 100.000 domini) si scaricano una volta a settimana solo su Wi-Fi, oppure con Impostazioni → «Aggiorna».
- **Fotocamera, microfono e posizione:** quando un sito li chiede, VARCO domanda prima a te. Le risposte da ricordare si vedono e si tolgono in Impostazioni → Permessi dei siti. La prima volta lo chiede anche Android.

### Test da fare
- [ ] **T476**: tieni premuto un link → «Apri in una scheda dietro», poi «Apri» nell’avviso.
- [ ] **T477**: tieni premuto un link → «Manda al PC»: si apre sul PC.
- [ ] **T478**: tieni premuta un’immagine → «Scarica l’immagine», poi menu → Download → aprila.
- [ ] **T479**: menu → «Trova nella pagina», scrivi una parola, usa le frecce, chiudi con Indietro.
- [ ] **T480**: menu → Cronologia: cerca una pagina di ieri e aprila; prova «Togli tutto il sito».
- [ ] **T481**: chiudi una scheda, aspetta che l’avviso sparisca, poi riaprila da Schede → pulsante in alto: Indietro funziona ancora.
- [ ] **T482**: apri un sito pieno di pubblicità, poi spegni il blocco per quel sito dal menu e confronta.
- [ ] **T483**: su un sito di videochiamate (es. una prova della webcam), consenti fotocamera e microfono; ricarica: non lo chiede più.
- [ ] **T484**: su una mappa chiedi la posizione e rispondi «Non consentire»; poi togli la risposta in Impostazioni → Permessi dei siti.

**Stato:**
- **Non provata su un telefono vero**, come la 0.51. Le schermate nuove e le loro regole sono provate sul PC con Robolectric, che usa il codice vero dell’app ma non mostra i siti. Passano tutte le 11 prove: quelle della 0.51 e quelle nuove.
- Il blocco annunci è provato con le liste vere scaricate dal CDN: 99.748 domini, 10.000 controlli in 27 ms. Una richiesta pubblicitaria passata dalla pagina viene fermata e contata.
- **Non provati:** pressione lunga vera sui siti, «Trova» dentro una pagina vera, download reali, la domanda di permesso di Android, il blocco annunci sui siti veri.
- **Limiti:** il blocco è meno completo di quello del PC: niente regole sugli indirizzi e niente filtri dentro la pagina, quindi gli annunci serviti dal sito stesso restano. Notifiche dei siti e contenuti protetti restano negati come prima.
- **Nuovi permessi Android nell’APK:** fotocamera, microfono e posizione. Si usano solo dopo il tuo «Consenti».

---

## Beta 0.51.0 — VARCO per Android rifatto: interfaccia nuova, invii sinceri, avviso di aggiornamento

APK: `dist\VARCO-Android-0.51.0.apk`, da installare **sopra** la 0.33 senza disinstallarla: schede, preferiti, password e collegamento col PC restano.
Installer PC: `dist\VARCO Setup 0.51.0.exe`. Sul PC cambia solo il numero di versione.

### Cosa cambia
- **Una barra sola in basso:** indirizzo, schede, menu. Il menu è corto; il resto sta in una pagina Impostazioni.
- **Pannello unico, se lo preferisci.** Impostazioni → Barra in basso: un solo pulsante apre schede, ricerca e comandi, come F1 sul PC.
- **La barra si riduce mentre leggi** e torna appena scorri in su. Si può spegnere.
- **Scuro, Chiaro e OLED**, con gli stessi colori del PC in tutti i temi.
- **Schede in griglia**, con ricerca. Si chiudono anche trascinandole di lato, e «Annulla» le riporta dov’erano. C’è anche «Chiudi tutte».
- **«Manda al PC» dice com’è andata davvero:** aperta sul PC, passata da internet, oppure in coda.
- **Pagina «Il tuo PC»:** se è raggiungibile, cosa aspetta in coda, «Controlla».
- **Avviso di aggiornamento.** Una volta al giorno VARCO guarda su GitHub se c’è un APK nuovo. L’installazione la confermi tu. Dalla 0.33 alla 0.51 si passa ancora a mano.

### Corretto
- Una pagina che non si apre ora spiega il motivo e offre «Riprova».
- Se Android chiude una pagina pesante, VARCO resta aperto e la ricarica.
- Ogni indirizzo veniva caricato due volte.
- Andando alla Home la pagina si perdeva: ora Indietro la riporta.
- Se il PC non riconosce più il telefono, le schede in coda restano e partono al nuovo collegamento.
- Con la tastiera aperta la pagina si accorcia: il campo in cui scrivi resta in vista.
- Il segreto del collegamento non finisce più nel backup di Google.

### Test da fare
- [ ] **T463**: installa l’APK sopra la 0.33: ritrovi schede, preferiti, password e il PC collegato.
- [ ] **T464**: da una pagina, menu → «Manda al PC»: l’avviso dice «Aperta sul PC» e la scheda è lì.
- [ ] **T465**: chiudi VARCO sul PC e manda una scheda: dice che è in coda. Riapri VARCO: parte da sola.
- [ ] **T466**: dal PC manda una scheda al telefono e tocca «Apri».
- [ ] **T467**: nella griglia tocca una scheda per aprirla, trascinane una per chiuderla, poi «Annulla».
- [ ] **T468**: in una pagina lunga scorri in giù e in su: la barra si riduce e torna, senza scatti.
- [ ] **T469**: Impostazioni → Barra in basso → «Pannello unico»: prova schede, ricerca e comandi.
- [ ] **T470**: passa tra Scuro, Chiaro e OLED: testi e icone di sistema si leggono sempre.
- [ ] **T471**: metti il telefono in modalità aereo e apri un sito; togli la modalità aereo e premi «Riprova».
- [ ] **T472**: scrivi in un campo in fondo a una pagina: la tastiera non lo copre.
- [ ] **T473**: accedi a un sito con una password salvata, usando impronta o PIN.
- [ ] **T474**: scarica un file, carica una foto su un sito, guarda un video a schermo intero.
- [ ] **T475**: gesto Indietro da pannelli, pagine, siti e Home: torna sempre di un passo.

**Stato:**
- **L’app non è mai stata aperta su un telefono.** Schermate e tocchi sono provati sul PC con Robolectric, che esegue il codice vero dell’app ma non mostra i siti.
- Così sono passati: le due barre, le tre modalità, testo al 130%, orizzontale, errori, «Annulla», trascinamento, dati nel formato della 0.33, riavvio.
- Il collegamento è provato contro il codice vero del PC: abbinamento, invio, coda, scheda dal PC, telefono dimenticato, nuovo abbinamento.
- **Non provati:** siti veri, tastiera e gesti veri, barra che si riduce, fotocamera e QR, impronta, scaricamento e installazione dell’aggiornamento, invio da fuori casa, l’installer del PC.
- **Limiti:** cambiando modalità, i siti già aperti passano a chiaro o scuro solo se li riapri. L’emulatore Android non parte finché la virtualizzazione (SVM) è spenta nel BIOS.
- **Installer PC con firma Widevine valida** (castLabs EVS), controllata durante la costruzione. La riproduzione su Netflix, Prime Video e Disney+ non è stata provata.

---

## Beta 0.50.0 — F11 accende la modalità compatta, via la modalità zen

Installer PC: `dist\VARCO Setup 0.50.0.exe`.

### Cosa cambia
- **F11 accende e spegne la modalità compatta**, in tutte le finestre e anche mentre sei dentro una pagina. Ctrl+Maiusc+K fa la stessa cosa. Il pulsante in basso a destra, che prima era della zen, ora è il suo. In F1 trovi «Modalità compatta».
- **Anche Home e Impostazioni vanno da bordo a bordo.** Prima lì le barre restavano e, vicino al bordo, rientravano da capo.
- **Una barra alla volta.** Le colonne prendono tutta l'altezza: niente più pezzi tagliati della barra in alto e delle schede negli angoli o accanto ai pannelli.
- **La barra degli indirizzi resta ferma mentre scrivi.** Prima scivolava via e tornava appena comparivano i suggerimenti. Ctrl+L la apre anche se è già aperta un'altra barra.
- **Si apre quando vuoi tu.** Passando in fretta sul bordo per andare su un altro monitor non si apre niente, e nemmeno mentre trascini o selezioni. Da una barra all'altra si passa subito.
- **Pannelli e vista divisa si muovono insieme alla barra.** Vale anche per pannelli web, notifiche e lettore. Se vai dalla barra al pannello accanto, il pannello non si sposta sotto il mouse. Scrivere in un pannello, nella Home o nelle Impostazioni non apre più la barra in alto.
- **Cambiando scheda dalla barra in basso** la pagina nuova non copre più la barra.
- **Corretto: Ctrl+F.** La ricerca nella pagina non compariva, nemmeno con le barre normali.
- **Corretto:** scegliendo una disposizione pronta, il bordo sensibile tornava a «Media».

### Tolto
- **Modalità zen.** Con lei spariscono due cose che la compatta non fa: coprire la barra delle applicazioni di Windows e zittire le notifiche. I video a schermo intero funzionano come prima; se premi F11 durante un video, esci dal video.
- Se avevi nascosto il pulsante della zen, resta nascosto quello della compatta: si riaccende da Impostazioni → Finestra e Home → Pulsanti visibili.

### Test da fare
- [ ] **T455**: premi F11 dentro un sito, sulla Home e nelle Impostazioni: le barre spariscono; di nuovo F11 e tornano.
- [ ] **T456**: in compatta porta il mouse su ogni bordo: compare solo la barra di quel lato, intera. In alto ci sono anche i pulsanti della finestra.
- [ ] **T457**: in compatta premi Ctrl+L, scrivi qualcosa e scegli un suggerimento: la barra resta ferma fino a Invio.
- [ ] **T458**: con due monitor, attraversa in fretta il bordo della finestra: non si apre nessuna barra.
- [ ] **T459**: in compatta apri la Cronologia dalla barra laterale e clicca una voce: il pannello non si sposta mentre ci arrivi.
- [ ] **T460**: in compatta dividi lo schermo trascinando una scheda dalla barra in basso sulla pagina.
- [ ] **T461**: Ctrl+F su un sito, con e senza compatta: scrivi e passa da un risultato all'altro con Invio.
- [ ] **T462**: un video a schermo intero, poi F11: esci dal video e la compatta resta com'era.

**Stato:**
- Provato in VARCO con un profilo di prova e pagine locali, misurando posizione di pagina e barre: le sette disposizioni, i tre temi, 780 px, vista divisa, pannelli, pannello web, due finestre, animazioni spente, tutorial, video a schermo intero, riavvio con la compatta accesa.
- **Non provati:** il mouse vero (nelle prove la sua posizione era simulata), due monitor, il trascinamento di una scheda per dividere lo schermo, il lettore multimediale sopra la barra, siti veri, l'installer.
- **Installer con firma Widevine valida** (castLabs EVS), controllata durante la costruzione. La riproduzione su Netflix, Prime Video e Disney+ non è stata provata.

---

## Beta 0.49.1 — Permessi dei siti e link verso le app, in un posto solo

Installer PC: `dist\VARCO Setup 0.49.1.exe`. Comprende anche la 0.49.0 (Impostazioni rifatte).

### Cosa cambia
Tutto in Impostazioni → Siti e privacy:
- **Permessi dei siti.** L'elenco di ogni sito a cui hai detto sì o no per microfono, fotocamera, notifiche, posizione e appunti. Puoi scegliere Consenti, Blocca o Chiedi senza aprire il sito. Con molti siti c'è un filtro.
- **Link verso le app.** I siti che aprono un programma del PC senza chiedere, come Steam o Discord. Con «Togli» VARCO torna a chiedere. Prima questa scelta non si poteva annullare.

### Test da fare
- [ ] **T452**: consenti le notifiche a un sito, poi mettilo su «Chiedi» dall'elenco: il sito sparisce e alla visita dopo VARCO chiede di nuovo.
- [ ] **T453**: da un sito apri un'app con «Consenti sempre», poi togli il sito dall'elenco: al clic dopo VARCO chiede di nuovo.
- [ ] **T454**: cerca «microfono» e «steam» nelle Impostazioni: compaiono i due elenchi.

**Stato:**
- Provato in VARCO con un profilo di prova e siti finti: cambio, ritorno a «Chiedi», «Togli», filtro, ricerca, tastiera, 780 px con testo al 130% e 500 px.
- **Non provati:** la domanda di nuovo su un sito vero e con un'app vera, l'installer.
- **Installer con firma Widevine valida** (castLabs EVS), controllata durante la costruzione. La riproduzione su Netflix, Prime Video e Disney+ non è stata provata.

---

## Beta 0.49.0 — Impostazioni rifatte da capo

Installer PC: è compreso in quello della 0.49.1. Progetto e scelte in `design/BRIEF-impostazioni.md`.

### Cosa cambia
- **Un indice e una pagina.** A sinistra 13 categorie con il loro stato («199.876 regole», «launcher acceso»), a destra le impostazioni. Niente più riquadri e pannello sopra.
- **La ricerca trova davvero.** Cerca ogni singola impostazione, anche con parole diverse («cache», «zoom», «dark»), senza accenti o con un errore di battitura. Ctrl+F porta alla ricerca.
- **Da sistemare.** Se qualcosa non va (scorciatoia occupata, liste scartate, telefono non in ascolto, aggiornamento non riuscito) compare in cima all'indice e un clic porta alla riga giusta.
- **Niente salta.** Dopo un clic restano fermi sia il punto della pagina sia la tastiera. Le conferme aspettano la risposta, senza scadere. Se torni alle Impostazioni ritrovi la categoria e il punto.
- **L'esito è sotto la riga:** cosa è stato fatto, oppure perché non è riuscito.
- **Nuovo qui:** accendere JARVIS e la lettura delle pagine; raggruppare le schede da sole; scegliere il monitor del companion anche senza aprire il pannello Giochi.

### Tolto
- Il cursore «Bagliore»: gli aloni restano com'erano al valore normale.
- I cinque riquadri della Home che non avevano più effetto: si gestiscono da «Personalizza la Home».
- Gli interruttori doppi e la sezione delle password di VARCO quando è vuota.

### Tasti
| Tasto | Effetto |
|---|---|
| Ctrl+F | Cerca tra le impostazioni |
| ↑ ↓ nell'indice | Cambia categoria |
| → o Tab | Entra nella categoria |
| Esc | Annulla una conferma, o svuota la ricerca |

### Test da fare
- [ ] **T443**: in Aspetto scorri fino alle tinte e cliccane alcune: la pagina resta ferma.
- [ ] **T444**: cerca «cache», «zoom», «dark» e «cronologai»: compare l'impostazione giusta.
- [ ] **T445**: solo tastiera: Ctrl+F, scrivi «sospendi», Invio, cambia il valore con le frecce.
- [ ] **T446**: trascina «Sfocatura» e «Colore d'accento»: lo sfondo e i colori seguono mentre trascini.
- [ ] **T447**: premi «Cancella…» sulla cronologia, aspetta dieci secondi: la domanda è ancora lì. Esc la annulla.
- [ ] **T448**: salva un preset, cambia tema, poi «Usa»: torna l'aspetto salvato.
- [ ] **T449**: stringi la finestra a circa 780 px e porta il testo al 130%: si legge tutto senza scorrere di lato.
- [ ] **T450**: vai in Aggiornamenti e dati e premi «Controlla ora»: l'esito compare sulla stessa riga.
- [ ] **T451**: collega o scollega un telefono, e apri il QR, dalla categoria Telefono.

**Stato:**
- Provato in VARCO con un profilo di prova: 105 controlli usati uno per uno senza salti né errori; preset, scorciatoie di ricerca, conferme, registro, importazione (solo la ricerca dei browser), ritorno alla pagina; contrasto di almeno 4,5:1 in tutte le categorie con tre temi per Scuro, Chiaro e OLED; 780 px e 500 px, testo al 130%.
- Gli stati con errori sono stati provati con dati finti.
- **Non provati:** telefono vero, Bitwarden ed estensioni installate, importazione da un browser, esporta e importa su file, avvio con Windows, aggiornamento da GitHub, lettori di schermo.

---

## Beta 0.48.1 — Lo stesso command center anche fuori da VARCO

Installer PC: `dist\VARCO Setup 0.48.1.exe`. Ultimo passo del progetto in `design/BRIEF-command-center-unico.md`.

### Cosa cambia
- **Seconda pressione della scorciatoia del launcher:** si apre lo stesso pannello di F1, sopra desktop o gioco. Il secondo anello non c'è più. Premi ancora, o F1, per tornare all'anello.
- **Resti dove sei, quando si può.** Copiare un link, scrivere una nota o fissare un fast link mostra una conferma per un secondo e si chiude. VARCO passa davanti solo se l'azione apre qualcosa lì.
- **Dice dove lavora:** in alto a destra c'è, per esempio, «in Personale». Segue il tema di VARCO, anche chiaro e OLED.
- **VARCO senza finestre:** lo dice e propone «Apri VARCO».
- **Nomi unici (F11).** «Launcher» è l'anello, «Command center» è il pannello. «Palette» e «Fast launcher» spariscono da pulsanti, Impostazioni e tour.

### Corretto strada facendo
- Con più finestre il launcher lavorava sempre sulla prima aperta. Ora usa l'ultima in cui sei stato.
- Le schede in vista divisa non avevano la foto quando cambiavi pagina. Ora sì.
- In F1, dopo un clic sull'anteprima, la tastiera non rispondeva più. Ora continui a scrivere.

### Test da fare
- [ ] **T438**: sul desktop premi la scorciatoia due volte, cerca una scheda e premi Invio: VARCO passa davanti su quella scheda.
- [ ] **T439**: in un gioco, due volte la scorciatoia, `+ prova` e Invio: compare «Nota aggiunta» e torni al gioco.
- [ ] **T440**: con due finestre di VARCO, usa la seconda e poi apri il pannello da fuori: in alto c'è il suo workspace.
- [ ] **T441**: chiudi tutte le finestre di VARCO (resta vicino all'orologio) e apri il pannello: Invio riapre VARCO.
- [ ] **T442**: clic fuori dal pannello: si chiude e il clic non arriva al programma sotto. Riaprendo entro 15 secondi ritrovi il testo.

**Stato:**
- Provato in VARCO con un profilo di prova: passaggio anello–pannello con scorciatoia, F1 e mouse; azioni che restano fuori e che aprono VARCO; nota, modulo ed errore; due finestre; nessuna finestra; tema scuro e chiaro; F1 e launcher aperti insieme.
- **Non provati:** sopra un gioco vero, la scorciatoia premuta davvero sulla tastiera (le prove chiamano la stessa funzione), più monitor, l'installer.

---

## Beta 0.48.0 — Il nuovo command center

Installer PC: `dist\VARCO Setup 0.48.0.exe`. Secondo passo del progetto in `design/BRIEF-command-center-unico.md`.

### Cosa cambia
- **Un pannello solo (F20).** F1 o Ctrl+Shift+P: elenco a sinistra, anteprima e azioni a destra. Bacheca, anello di F1 e la loro impostazione non ci sono più; chi usava l'anello trova il pannello.
- **Niente si sposta.** La misura non cambia con i risultati e le sezioni hanno sempre lo stesso ordine. Se scrivi una domanda, «Chiedi a JARVIS» entra tra i migliori risultati.
- **Foto delle schede.** VARCO ricorda com'era una pagina quando la lasci, anche se poi la scheda si addormenta. Le foto stanno solo in memoria: mai su disco, mai in incognito. Spariscono quando chiudi la scheda o VARCO, o cancelli la cronologia.
- **Crea al volo.** `+ comprare la farina` e Invio crea la nota. Con Tab scegli «Modifica prima» e cambi testo o workspace. Se qualcosa non riesce, il motivo compare lì e il testo resta.
- **Ogni comando dice cosa fa**, nel riquadro a destra.

### Corretto strada facendo
- I pallini dei workspace hanno il loro colore: nel command center erano sempre grigi.
- Una nota scritta dal command center in incognito finiva in note nascoste. Ora va in un workspace vero, scritto sotto la voce.
- Se un'azione non riesce compare una notifica. Prima non succedeva niente.
- Una pagina bloccata non trattiene più F1: dopo mezzo secondo si apre comunque.

### Tasti
| Tasto | Effetto |
|---|---|
| ↑ ↓ | Risultato precedente o successivo |
| Alt+↑ ↓ | Salta di sezione |
| Invio | Azione principale |
| Tab, Maiusc+Tab | Scorre le azioni a destra |
| Ctrl+1…8 | Dove cercare |
| Ctrl+M | Mostra tutti, o meno |
| Esc | Svuota il testo; se è vuoto, chiude |

### Test da fare
- [ ] **T431**: F1, scrivi 2–3 lettere, Invio: apri la scheda giusta senza toccare il mouse.
- [ ] **T432**: gira tra tre o quattro siti, poi F1 e ↓: ogni scheda mostra la sua foto.
- [ ] **T433**: lascia addormentare una scheda: la foto c'è ancora, con «Addormentata».
- [ ] **T434**: `+ prova` e Invio: la nota è in Note. Poi `+ prova`, Tab, Invio, e mandala in un altro workspace.
- [ ] **T435**: un progetto, un server acceso e un file mostrano modifiche, registro e prime righe.
- [ ] **T436**: stringi la finestra: il riquadro a destra sparisce e le azioni passano sotto l'elenco.
- [ ] **T437**: se usavi l'anello, dopo l'aggiornamento F1 apre il pannello e in Impostazioni non c'è più «Stile».

**Stato:**
- Provato in VARCO con un profilo di prova:
  - foto (anche di una scheda addormentata), 67 schede insieme, progetto, file, domanda, crea e modifica, errore;
  - tastiera, mouse, clic fuori e testo ritrovato;
  - temi scuro, chiaro e OLED, finestra da 780 px, Home, vista divisa, incognito;
  - passaggio dal vecchio stile ad anello.
- **Non provati:** un server acceso, la risposta vera di JARVIS, un lettore di schermo, l'installer.
- **Diverso dall'anteprima:** la risposta di JARVIS arriva come notifica, come prima, e non nel riquadro. «Cambia la scorciatoia» non c'è, perché in VARCO le scorciatoie dei comandi sono fisse.
- Il secondo anello del launcher c'è ancora: lo sostituisce la 0.48.1.

---

## Beta 0.47.8 — Launcher: si vede cosa c'è dietro, un colore solo

Installer PC: `dist\VARCO Setup 0.47.8.exe`. Primo passo verso il command center unico (progetto in `design/BRIEF-command-center-unico.md`).

### Cosa cambia
- **Niente più velo sullo schermo (F23).** Sul desktop c'è solo un'ombra morbida dietro l'anello; in gioco nemmeno quella. I riquadri sono più pieni e le scritte che poggiavano sul velo hanno un fondo loro, così si leggono anche su uno sfondo chiaro.
- **Un colore solo (F12).** Selezione, arco e pulsanti usano sempre l'accento del tema. Il colore del profilo resta come pallino accanto al nome del programma.
- **Il clic fuori chiude davvero.** Prima non funzionava. Il clic si ferma al launcher e non arriva al gioco o al programma sotto.
- «Cerca, o premi 1–8» si legge meglio, e un posto libero scelto si colora come gli altri.

### Test da fare
- [ ] **T427**: apri il launcher sul desktop: vedi quello che avevi aperto, con un'ombra solo dietro l'anello.
- [ ] **T428**: aprilo sopra un gioco: nessun velo e nessuna ombra, e i settori si leggono anche in una scena chiara.
- [ ] **T429**: clicca lontano dall'anello: il launcher si chiude e il gioco non riceve il clic.
- [ ] **T430**: con un programma che ha un profilo, il pallino accanto al nome ha il suo colore; tutto il resto ha l'accento del tema.

**Stato:**
- Provato in VARCO con un profilo di prova:
  - anello vuoto e pieno, modifica del profilo, più anelli;
  - sfondo chiaro e sfondo scuro messi dietro per la prova;
  - clic fuori, sull'ombra e al centro. Windows conferma che fuori dall'anello il clic resta al launcher.
- **Non provati:** un gioco vero (T428, T429), soprattutto a schermo intero esclusivo, e l'installer.

---

## Beta 0.47.7 — La cornice: una barra sola, icone distinte, tema chiaro leggibile

Installer PC: `dist\VARCO Setup 0.47.7.exe`. Quarta parte delle correzioni della critica di design: la cornice.

### Cosa cambia
- **Una barra sola in alto (F21).** Marchio, navigazione, indirizzo e pulsanti di Windows stanno nella stessa riga: da 94 a 56 px, quindi **38 px in più per la pagina**. La finestra si trascina dal marchio e dagli spazi vuoti della barra. Nelle finestre strette spariscono prima la versione, poi la scritta VARCO; il logo resta.
- **Icone distinte (F15).**
  - Il workspace Personale ha una persona (prima una seconda casetta, uguale alla Home).
  - «Aggiungi pannello web» ha un pannello con il +, diverso da «Nuovo workspace».
  - «Scambia i lati» e «Modalità zen» hanno un disegno loro (prima erano uguali al pulsante della barra laterale).
  - Le linee tra i gruppi della barra laterale si vedono meglio, e non ce ne sono più due di fila.
  - Il pulsante JARVIS in alto apre il pannello JARVIS. Prima riportava alla Home.
- **Contatore e riapri scheda (F22).** Passando sul numero leggi «3 schede aperte, Home esclusa». «Riapri scheda» è una freccia che torna indietro, non più un cerchio che sembrava «Ricarica».
- **Home (F24, F25, F26).** Il motto è più grande e contrastato. I link rapidi non hanno più un riquadro dentro il riquadro. I titoli sono in ordine per i lettori di schermo.
- **Command center.**
  - **Legenda dei prefissi (F3):** `@ # / > g ? +` sono in una riga sotto la casella, finché non scrivi. Prima erano nel testo della casella, tagliato a metà.
  - **«Apri subito» (F6):** tessere compatte con icona e titolo; diventano grandi solo se c'è una miniatura vera. Prima la foto di una scheda nascosta poteva non arrivare mai e restava un riquadro vuoto.
  - **Clic fuori per sbaglio (F16):** riaprendo entro 15 secondi ritrovi il testo, già selezionato. Con Esc invece riparti da zero.
- **Il mouse fermo non sceglie più (F17).** Nel launcher e nelle anteprime del command center il puntatore conta solo dopo che lo sposti di qualche pixel.
- **Tema chiaro.** I pulsanti di Windows erano bianchi su bianco: ora sono scuri, anche se il tema chiaro è solo di un workspace. Sono leggibili anche il motto, «Apri subito» e la barra in incognito.

### Test da fare
- [ ] **T421**: trascina la finestra dal marchio VARCO e dallo spazio a sinistra dei pulsanti di Windows. Doppio clic: si ingrandisce. Indirizzo e pulsanti si cliccano normalmente.
- [ ] **T422**: ingrandisci a tutto schermo e prova i pulsanti riduci, ingrandisci e chiudi: sono alti quanto la barra e non coprono niente.
- [ ] **T423**: nella barra laterale Home e Personale sono diversi; il cerchio in alto a destra apre JARVIS.
- [ ] **T424**: F1, scrivi qualcosa, clicca fuori, riapri con F1. Il testo è ancora lì. Con Esc no.
- [ ] **T425**: tieni il mouse fermo al centro e apri il launcher: la scelta non cambia finché non muovi il mouse.
- [ ] **T426**: tema chiaro: pulsanti di Windows, motto e command center si leggono.

**Stato:**
- Provato in VARCO con un profilo di prova:
  - barra unica in sette disposizioni, finestra stretta (780 px), zen, compatta e incognito;
  - pulsanti di Windows nei temi scuro e chiaro;
  - JARVIS, legenda, tessere, testo ritrovato, mouse fermo nel launcher e nel command center.
- **Non provati:** trascinare la finestra a mano (T421), la finestra ingrandita (T422), i link rapidi con dei siti dentro, schermi con ridimensionamento diverso dal tuo e l'installer.

---

## Beta 0.47.6 — Command center per tastiera e lettori di schermo

Installer PC: `dist\VARCO Setup 0.47.6.exe`. Terza parte delle correzioni della critica di design: accessibilità e tastiera.

### Cosa cambia
- **I lettori di schermo seguono il command center (F7).** Prima le righe erano blocchi muti: muovendoti con ↑/↓ non veniva letto niente.
  - La casella di ricerca è una «casella combinata» che punta all'elenco dei risultati, e il risultato scelto viene letto a ogni freccia.
  - Ogni sezione (Comandi, JARVIS, Crea…) è un gruppo con il suo nome.
  - Scrivendo, dopo un attimo viene letto quanti risultati ci sono e il primo; con Tab viene letta l'azione scelta.
- **Tutto da tastiera (F8).**
  - **Ctrl+1…8** sceglie «Dove cercare»: 1 Ovunque, 2 Questo workspace, 3 Schede, 4 Progetti, 5 Fast link, 6 Comandi, 7 Web, 8 JARVIS. La scorciatoia è scritta nel suggerimento di ogni pulsante. Prima «Questo workspace» si raggiungeva solo col mouse.
  - **Ctrl+M** apre «Mostra tutti» della sezione in cui sei (e la richiude). Il tasto compare accanto a «Mostra tutti» quando sei in quella sezione.
  - Alt+1…9 resta dei fast link e Ctrl+0 dello zoom.
- **Etichette più leggibili (F19).** Il testo tenue passa dal 40% al 58% (contrasto circa 6:1, prima 3.7:1). Le etichette piccole («APRI SUBITO», i numeri delle sezioni, i nomi sull'anello) crescono a 11px con meno spaziatura tra le lettere. Anche il testo secondario è un po' più chiaro, per restare un gradino sopra.

### Test da fare
- [ ] **T417**: con l'Assistente vocale di Windows (Ctrl+Win+Invio) apri F1 e scendi con ↓: viene letto il risultato scelto. Con Tab viene letta l'azione.
- [ ] **T418**: F1, Ctrl+2. Si accende «Questo workspace». Ctrl+1 torna a «Ovunque».
- [ ] **T419**: F1, scendi fino a Comandi (Alt+↓), premi Ctrl+M. Compaiono tutti i comandi; Ctrl+M di nuovo li richiude.
- [ ] **T420**: le etichette piccole del command center si leggono bene nei temi scuro, chiaro e OLED.

**Stato:**
- Provato in VARCO con un profilo di prova:
  - ruoli e risultato scelto (combobox, listbox, aria-selected);
  - annunci di Tab e Ctrl+2;
  - Ctrl+M su Comandi (da 14 a 53 righe);
  - colore delle etichette.
- **Non provati:** un vero lettore di schermo (T417), il tema chiaro (T420) e l'installer.

---

## Beta 0.47.5 — Command center e launcher dicono le cose come stanno

Installer PC: `dist\VARCO Setup 0.47.5.exe`. Seconda parte delle correzioni della critica di design: stati e testi.

### Cosa cambia
- **«Niente in VARCO per …» (F5).** Prima web, JARVIS e Crea riempivano sempre il command center, così non capivi mai che in VARCO non c'era niente. Ora, se nessuna scheda, progetto, fast link o comando corrisponde, una riga lo dice in cima; sotto restano le proposte (cerca sul web, chiedi a JARVIS, crea). Vale per la bacheca e per l'anello. Non compare se stai già cercando sul web o in JARVIS.
- **Il launcher cerca anche tra le schede di VARCO (F9).** Prima scriveva «né in VARCO» senza guardarle. Ora le schede aperte compaiono nei risultati come «Scheda di VARCO», e Invio ci porta. Il messaggio «Niente per …» elenca dove ha cercato davvero (fast link, app, schede di VARCO) ed è un testo semplice, non più un riquadro che sembra un risultato.
- **La scorciatoia del launcher nel command center è quella vera (F10).** Prima diceva sempre Ctrl+Alt+Spazio, anche quando VARCO era passato ad Alt+Shift+Spazio perché la prima era occupata. Se il launcher è spento, non ne mostra nessuna.
- **Anello più chiaro (F13).** Nel nucleo non c'è più «COMMAND CENTER» né «PERSONALE PRIMA»: ora c'è «Prima: Personale» con il pallino del colore del workspace.
- **Nucleo del launcher (F14).** Senza programmi in primo piano mostra solo «Generale» (prima la frase era tagliata a metà).

### Test da fare
- [ ] **T413**: F1, scrivi qualcosa che non esiste (es. «qqzxwv»). In cima c'è «Niente in VARCO per «qqzxwv»», sotto Web, JARVIS e Crea. Con il prefisso «g » (web) la riga non c'è.
- [ ] **T414**: con una scheda aperta (es. example.com), apri il launcher e scrivi «exa». La scheda compare come «Scheda di VARCO»; Invio ti porta lì.
- [ ] **T415**: F1, scrivi «launcher». Accanto a «Apri il launcher» c'è la tua scorciatoia vera, la stessa che il launcher mostra in alto.
- [ ] **T416**: F1 in stile anello. Nel nucleo c'è «Prima: Personale» con il pallino colorato.

**Stato:**
- Provato in VARCO con un profilo di prova: command center (bacheca e anello) e launcher, con le ricerche «qqzxwv», «exa» e «launcher».
- **Non provati:** Invio su una scheda trovata dal launcher (T414) e l'installer.

---

## Beta 0.47.4 — Command center rifinito

Installer PC: `dist\VARCO Setup 0.47.4.exe`. Prima parte delle correzioni della critica di design di barra, launcher e command center (`.impeccable/critique/`).

### Cosa cambia
- **Niente più barre di scorrimento bianche nel command center (F1).** Tornano quelle scure di VARCO. Anche la lista del launcher ha barre scure.
- **La card «Crea» non esce più dal bordo (F2).** I titoli lunghi ("Sessione dalle schede aperte", "Prompt per JARVIS") vanno a capo e la bacheca non scorre più di lato.
- **Sulla Home lo sfondo dietro il command center è sfocato (F4).** Prima la Home restava nitida e si vedevano due campi di ricerca. Lo stesso succede su una pagina web quando VARCO non riesce a fotografarla.
- **Meno luce attorno alle cose (F18).** Tolto il bagliore da tessere selezionate, azioni, icone "live", righe dell'anello e nucleo del launcher, e la sfumatura della card JARVIS. Resta solo sull'arco dell'anello.
- **Le tessere non toccano più il bordo (F27).** Un po' di margine attorno alla bacheca, così anche il bordo della selezione si vede intero.

### Test da fare
- [ ] **T410**: sulla Home premi F1. Lo sfondo è sfocato, nessuna barra bianca, la card «Crea» è intera a destra.
- [ ] **T411**: su una pagina web premi F1. La pagina dietro è sfocata e riconoscibile, con il tema chiaro, scuro e OLED.
- [ ] **T412**: Ctrl+Alt+Spazio (o la tua scorciatoia). Il launcher si apre senza alone attorno al nucleo; scrivendo, la lista dei risultati ha barre scure.

**Stato:**
- Provato in VARCO con un profilo di prova: command center su Home e su pagina web, launcher in modalità fast.
  - Larghezza del contenuto uguale a quella visibile (prima 1272 contro 1204).
- **Non provati:** il tema chiaro (T411) e l'installer.

---

## Beta 0.47.3 — La cornice divisa in parti

Installer PC: `dist\VARCO Setup 0.47.3.exe`. Per chi usa VARCO non cambia niente: è un riordino del codice.

### Cosa cambia
- **`renderer.js` passa da 3.200 righe a 100, divise in 11 file.** Le altre parti sono nella cartella `ui/`, una per area:

| File | Cosa contiene |
|---|---|
| `base.js` | stato e comandi |
| `work.js` | giochi, progetto, JARVIS |
| `home.js` | Home |
| `settings.js` | sito, blocco annunci, Impostazioni |
| `appearance.js` | aspetto |
| `panels.js` | file, note, notifiche, cronologia, download |
| `tabs.js` | schede, compatta, pannelli web |
| `frame.js` | vista divisa e disegno della cornice |
| `screenshot.js` | screenshot e anteprima dei link |
| `address.js` | barra degli indirizzi, ricerca, zoom |

  La parte più lunga ha circa 560 righe.
- **Il codice è lo stesso, spostato.** Sono script normali che condividono le stesse variabili, e `index.html` li carica nell'ordine di prima.
  - Uno script ha verificato che, rimettendo insieme le parti, si ottiene esattamente il file originale.
  - Un analizzatore del codice (acorn) ha controllato che nessuna funzione venga usata al caricamento prima che la sua parte sia stata letta.
- **L'unica cosa spostata davvero:** l'iscrizione agli aggiornamenti dello stato e ai messaggi della cornice ora sta in fondo a `renderer.js`, quando tutte le parti sono caricate.
- `npm run check` controlla anche `ui/`, e l'installer include la cartella.

### Test da fare
- [ ] **T409** — Un giro veloce: schede, pannello laterale (preferiti, note, file, cronologia), Impostazioni, barra degli indirizzi con i suggerimenti, Ctrl+F, screenshot, vista divisa. Tutto come prima.

**Stato:**
- 293 test superati, 162 file controllati.
- **Provato in VARCO** con un profilo di prova, con lo stesso test sulla versione divisa e su quella di prima:
  - 21 funzioni della cornice presenti;
  - stato ricevuto, con 19 schede;
  - 10 pannelli laterali che si aprono con il titolo giusto;
  - le Impostazioni, il gestore delle schede, i download, i suggerimenti e la Home.
  - Risultati identici nelle due versioni, nessun errore nella console.
- **Non provati:** screenshot e vista divisa con il mouse (T409), e l'installer.

---

## Beta 0.47.2 — Cifratura dei segreti aggiornata per Electron 45

Installer PC: `dist\VARCO Setup 0.47.2.exe`.

### Cosa cambia
- **La cifratura di Windows usata da VARCO passa alla nuova versione asincrona** di Electron (`safeStorage`). Quella vecchia nella 45 è deprecata e verrà tolta.
- Riguarda tre cose:
  - le password salvate prima di Bitwarden;
  - le chiavi dei telefoni collegati;
  - i segreti dei progetti.
- Bitwarden non passa da qui: VARCO non conserva la master password né i segreti del vault.
- È tutto in un modulo solo, `lib/secure-store.cjs`. La protezione resta la stessa: DPAPI, legata al tuo account Windows.
- **I dati già salvati si leggono senza conversioni.** Il formato è lo stesso (`v10`) e vale nei due sensi: anche la 0.47.1 legge quelli nuovi, se mai tornassi indietro.
- Cosa cambia per chi usa VARCO:
  - **Telefono:** le chiavi degli abbinamenti vengono lette una volta all'avvio e restano solo in memoria, invece di essere decifrate a ogni messaggio.
  - **Comandi dei progetti:** il comando parte qualche millisecondo dopo il clic, dopo che VARCO ha letto i segreti.

### Test da fare
- [ ] **T406** — Telefono collegato: manda una scheda dal telefono al PC, e una dal PC al telefono. Funziona senza abbinarlo di nuovo.
- [ ] **T407** — Un progetto con segreti, per esempio il monitor del Manifest di Destiny: il comando o il monitor li riceve ancora.
- [ ] **T408** — Impostazioni → Password, se ne hai ancora in VARCO: «Mostra» e «Copia» funzionano.

**Stato:**
- 293 test superati, 152 file controllati.
- **Provato in VARCO** con un profilo di prova:
  - un valore salvato con la vecchia cifratura si legge con la nuova, e viceversa;
  - un dato rovinato dà «non leggibile» invece di un errore;
  - telefono finto abbinato con una chiave nel formato della 0.47.1: risposta 200, apribile; con una chiave sbagliata: 403;
  - password: importazione da CSV, «Mostra», sincronizzazione, nuova importazione senza doppioni, eliminazione;
  - progetto finto: un segreto nuovo e uno nel formato vecchio arrivano tutti e due al comando, e un secondo avvio dello stesso comando viene rifiutato.
- **Non provati** sui dati veri: il tuo telefono (T406), i tuoi progetti (T407) e le tue password (T408).

---

## Beta 0.47.1 — Pulizia del progetto

Installer PC: `dist\VARCO Setup 0.47.1.exe`. Per chi usa VARCO non cambia niente: è una versione di riordino.

### Cosa cambia
- **Documenti in ordine.**
  - Le 41 guide e liste di prova vecchie, prima nella cartella principale, sono in `docs/guide-vecchie/`. `ICONE.md` è in `docs/`.
  - Da questa guida sono uscite le sezioni dalla 0.37 alla 0.39, ora in `docs/guide-vecchie/GUIDA_0.37-0.39.md`: si passa da circa 1.000 a circa 600 righe.
  - I link del README puntano ai nuovi percorsi.
- **`npm run check` trova i file da solo** (`scripts/check.cjs`).
  - Prima l'elenco era scritto a mano e 27 file non venivano controllati: tra questi `project-page.js`, `companion.js` e `lib/web-rules.cjs`.
  - Ora sono 151 file, e quelli nuovi entrano senza doverli aggiungere.
- **Codice morto tolto.**
  - Il vecchio percorso «a foto» della modalità compatta (0.35): l'elemento nella cornice, i suoi stili e il comando `compactPeekReady`.
  - La pulizia del motore del blocco unico (fino alla 0.44).
  - I parametri vecchi di Electron nel cambio d'identità durante la navigazione.
- **Installer non più doppi.** `npm run setup` lasciava in `dist\setup-build` una seconda copia di ogni installer, circa 100 MB a versione. Ora resta solo quella in `dist\`.

### Test da fare
- [ ] **T404** — Modalità compatta: avvicinando il mouse al bordo le barre entrano e poi escono, come prima.
- [ ] **T405** — Login Google e YouTube funzionano come nella 0.47.0.

**Stato:**
- 293 test superati, 151 file controllati.
- **Provato in VARCO** con un profilo di prova:
  - le barre della modalità compatta entrano e escono, senza errori;
  - l'identità per sito è giusta: Chrome 156 su example.com, YouTube e Wikipedia; quella originale di Electron sul login Google.
- **Non provati:** la modalità compatta con il mouse vero (T404) e l'installer.

---

## Beta 0.47.0 — Motore nuovo: Electron 45 (Chromium 156)

Installer PC: `dist\VARCO Setup 0.47.0.exe` (con la firma VMP).

### Cosa cambia
- **VARCO passa da Electron 39 (Chromium 142) a Electron 45 (Chromium 156)**, sempre nella versione di castLabs con Widevine (`v45.5.0+wvcus`).
  - Electron 39 non era più supportato: niente più correzioni di sicurezza. La 45 è l'ultima versione stabile.
  - Chromium 156 è vicino al Chrome di oggi (158): per i siti VARCO è un browser recente, non uno di un anno fa.
- **YouTube torna all'identità di tutti gli altri siti.**
  - Nella 0.46.4, con Electron 39, su YouTube VARCO si presentava come Electron: come Chrome non superava la verifica anti-bot e il video si fermava a circa 45 secondi.
  - Con Electron 45 la verifica passa anche come Chrome: 5 video su 5 oltre il minuto, stato dello streaming «verifica superata».
  - Così l'identità è di nuovo una sola. Ne beneficiano anche i video di YouTube incorporati in altri siti, che con la regola speciale potevano ancora fermarsi.
- **Correzione interna per il nuovo motore:** il ponte delle icone delle estensioni (`preload.cjs`) usava un modulo di Node che Electron 45 non permette più nei preload in sandbox. Ora ha un suo piccolo gestore di eventi.
- Dalla 45 Electron non si scarica più da solo con `npm install`: per gli sviluppatori c'è `npm run electron:download`.

### Test da fare
- [ ] **T399** — Installa la 0.47.0: VARCO si apre con le tue schede e i tuoi workspace come prima.
- [ ] **T400** — Bitwarden: l'icona c'è, l'estensione si sblocca, compila un accesso e salva una password nuova. **📸**
- [ ] **T401** — YouTube nel workspace con account separati e in quello normale: niente pubblicità, il video va oltre i 2 minuti senza «Si è verificato un problema».
- [ ] **T402** — Un contenuto protetto (Spotify o Netflix): parte. Widevine è stato provato pronto, ma la firma VMP la provano solo i servizi veri.
- [ ] **T403** — Le cose di tutti i giorni: login Google, schede divise, finestrella del video, screenshot, lettore multimediale, launcher, companion. Annota tutto quello che sembra diverso da prima.

**Stato:**
- 293 test superati (tolto quello della regola speciale di YouTube).
- **Provato in VARCO** con un profilo di prova:
  - avvio senza errori (finestra, 18 schede, ponte delle estensioni, blocco annunci pronto, Widevine 4.10 pronto);
  - YouTube con l'identità Chrome 156: 5 video su 5 con «verifica superata», oltre i 63 secondi, niente pubblicità;
  - gli altri siti hanno la stessa identità.
- **Non provato:**
  - le estensioni: il profilo di prova non ne ha. Bitwarden va provato da te (T400);
  - i video incorporati in altri siti;
  - le funzioni dei punti T402–T403.
- **Da sapere:** nella 45 la cifratura di Windows usata per password e segreti (`safeStorage`) è segnata come «da sostituire» ma funziona ancora. Andrà aggiornata in una versione futura.

---

## Beta 0.46.4 — Correzione: YouTube fermava il video dopo circa 45 secondi

Installer PC: `dist\VARCO Setup 0.46.4.exe` (con la firma VMP).

### Cosa cambia
- **Il video di YouTube si fermava dopo circa 45 secondi con «Si è verificato un problema. Aggiorna o riprova più tardi»**, a ogni ricarica, anche con il blocco degli annunci spento.
  - **Causa vera (misurata):**
    - a chi si presenta come Chrome, YouTube chiede la prova di essere un Chrome autentico: è la verifica anti-bot (BotGuard) del suo streaming;
    - dalla 0.37.2 VARCO si presenta come Chrome, ma il suo motore (Electron) non supera quella verifica;
    - lo streaming manda circa 45 secondi di video in stato «verifica in attesa», poi passa a «verifica obbligatoria» e smette di mandare video; il player mostra l'errore.
  - **Come l'ho trovato:** ho letto lo stato della protezione dentro lo streaming di YouTube.
    - Chrome vero, stessa connessione: «superata» dall'inizio, il video va.
    - VARCO: «in attesa», poi «obbligatoria», e il video si ferma.
    - Un'app di prova con lo stesso motore: 3 volte su 3 il video va con l'identità di Electron, 3 volte su 3 si ferma con quella di Chrome.
  - **Correzione:**
    - solo su YouTube (pagine, video e verifica) VARCO si presenta con la sua identità vera di Electron. Così YouTube non chiede la verifica da Chrome;
    - gli altri siti e il login Google restano come prima.
  - Il blocco degli annunci non c'entrava: lo stesso errore compariva anche con il blocco spento.
- **Le liste del blocco erano ferme ad agosto.**
  - VARCO le scaricava dalla copia nel progetto della libreria (Ghostery), che non viene più aggiornata da agosto. Le regole contro gli annunci di YouTube cambiano quasi ogni giorno, e quelle di VARCO avevano 4 mesi: per questo gli annunci erano tornati.
  - **Correzione:**
    - ora le liste arrivano dal servizio di aggiornamento di Ghostery, aggiornato ogni giorno da uBlock ed EasyList;
    - ci sono anche le liste nuove di uBlock del 2025 e del 2026;
    - le liste si controllano **ogni giorno** (prima ogni 7) e anche mentre VARCO resta aperto. Dopo un aggiornamento scartato si riprova dopo 3 ore;
    - al primo avvio le liste vecchie si sostituiscono da sole, sempre con la solita verifica prima di usarle.
- Vale in tutti i workspace, compresi quelli con account separati.

### Test da fare
- [ ] **T394** — Dopo l'installazione aspetta un minuto: VARCO scarica le liste nuove. Nello scudo, «Liste» mostra la data di oggi.
- [ ] **T395** — Nel workspace con account separati apri un video di YouTube e guardalo per almeno 2 minuti: niente pubblicità e niente «Si è verificato un problema». **📸**
- [ ] **T396** — Lo stesso nel workspace normale, con il tuo account.
- [ ] **T397** — Su un altro sito (per esempio Gmail o un sito qualsiasi) e sul login Google tutto funziona come prima.
- [ ] **T398** — Video di YouTube incorporato in un altro sito: annota se va o se si ferma (vedi «Da sapere»).

**Stato:**
- 294 test superati.
- **Provato in VARCO** con un profilo di prova, senza account, blocco acceso con le liste nuove: 3 video su 3 oltre il minuto, stato «verifica superata», niente pubblicità. Prima della correzione: tutti fermi a circa 45 secondi.
- **Provato sul tuo profilo**, nel workspace con account separati e con l'account collegato: 2 video su 2 oltre i 64 secondi, stato «verifica superata», niente pubblicità. Le liste nuove sono arrivate da sole all'avvio.
- **Da sapere:**
  - È una regola di YouTube non documentata: può cambiare ancora.
  - Un video di YouTube incorporato in un altro sito usa l'identità di quel sito, cioè quella di Chrome. Quindi lì può ancora fermarsi.
  - La soluzione definitiva è un motore più recente (Electron 45 al posto del 39, che non è più supportato): è un aggiornamento grande, da fare in una versione a parte.

---

## Beta 0.46.3 — Correzione: gli annunci di YouTube non venivano tolti

Installer PC: `dist\VARCO Setup 0.46.3.exe` (con la firma VMP).

### Cosa cambia
- **Su YouTube partivano le pubblicità anche con il blocco attivo**, e spesso dopo un po' il video si fermava con «Si è verificato un problema. Riprova più tardi». Succedeva anche negli account separati.
  - **Causa, dalla 0.45:** le regole di uBlock per YouTube sono piccoli script (scriptlet) che tolgono gli annunci dai dati del video. Il loro codice sta nelle «risorse» di uBlock, e i motori nati dalle liste separate non le avevano. Così gli annunci restavano, ma i loro controlli venivano bloccati: è proprio quello che YouTube punisce.
  - **Correzione:**
    - le risorse di uBlock (`resources.json`) si scaricano e si controllano insieme alle liste;
    - chi ha già le liste le riceve da solo al primo avvio;
    - gli script del blocco partono all'avvio della pagina, prima dei suoi script, così YouTube non vede mai gli annunci.
  - Nel registro del blocco, su YouTube, le pubblicità bloccate scendono a zero: non c'è più un annuncio da controllare.
- Vale in tutti i workspace, compresi quelli con account separati.

### Test da fare
- [ ] **T391** — Dopo l'installazione aspetta qualche secondo (VARCO scarica le risorse una volta sola). Poi, nel workspace con account separati, apri un video di YouTube: non partono pubblicità. **📸**
- [ ] **T392** — Guarda lo stesso video per qualche minuto: va avanti senza «Si è verificato un problema». Se compare ancora, prova lo scudo → «Spento» → 1 ora e ricarica, e annota se con il blocco spento succede lo stesso: serve a capire se resta un problema del sito.
- [ ] **T393** — Un video anche nel workspace normale: niente pubblicità, il video va.

**Stato:**
- 292 test superati.
- **Provato in VARCO** con un profilo di prova, senza account:
  - prima della correzione: pubblicità di circa 15 secondi, sia nel workspace normale sia con gli account separati, con i controlli bloccati;
  - dopo: niente pubblicità, dati degli annunci tolti prima che il player li legga, video da 0 secondi in avanti;
  - 31 script per YouTube eseguiti all'avvio della pagina.
- **Da sapere:**
  - In questo ambiente di prova, su alcuni video l'errore «Something went wrong» dopo 30–60 secondi è comparso anche con il blocco spento. Quindi una parte del problema può venire dal nuovo sistema di streaming di YouTube.
  - Per questo il test T392 confronta blocco acceso e spento sul tuo account vero.

---

## Beta 0.46.2 — Correzioni: salvataggio con Bitwarden e ritorno al launcher dopo un accesso

Installer PC: `dist\VARCO Setup 0.46.2.exe` (con la firma VMP).

### Cosa cambia
- **Salvare una password con Bitwarden chiudeva VARCO e non salvava niente.**
  - Per salvare, Bitwarden apre il suo modulo in una finestra sua. VARCO la trasformava in una scheda e diceva a Bitwarden che la sua finestra era quella di VARCO.
  - Così «Salva», «Salva e inserisci» o «Chiudi» chiudevano la finestra di VARCO, prima ancora che Bitwarden avesse salvato.
  - **Ora** il modulo di Bitwarden si apre in una finestrella separata e si chiude da sola dopo il salvataggio. Un'estensione non può più chiudere una finestra di VARCO: al massimo chiude le schede che ha aperto lei.
- **Installare Bitwarden poteva far chiudere VARCO.** Appena installata, VARCO le dà l'accesso ai siti e la ricarica, ma lo faceva mentre il suo processo in background stava ancora partendo, e Chromium si fermava. Ora aspetta che sia partito.
- **Dopo un accesso il sito non riportava al launcher del gioco** (Steam, Epic, Discord e altri servizi).
  - Il sito rimanda al launcher con un link speciale, per esempio `steam://…` o `nomegioco://login?token=…`, e VARCO li bloccava tutti.
  - **Ora**, come Chrome, VARCO chiede «Aprire «Steam»?» con «Apri» e «Annulla». C'è anche «Consenti sempre a questo sito di aprire i link steam:», così la volta dopo non chiede più.
  - Vale per i link nella pagina, per quelli che aprono una finestra nuova e per i rimandi del server.
  - Restano sempre bloccati i tipi di link pericolosi (quelli che avviano programmi o file, come `ms-msdt:` e `search-ms:`).
  - Se nessuna app del PC apre quel tipo di link, compare un avviso.

### Test da fare
- [ ] **T386** — Su un sito accedi a un account nuovo: Bitwarden propone di salvarlo. Apri il modulo e premi «Salva»: si apre in una finestrella a parte, si chiude da sola, VARCO resta aperto e in Bitwarden la password c'è. **📸**
- [ ] **T387** — Apri di nuovo il modulo di Bitwarden e premi «Chiudi»: si chiude solo la finestrella.
- [ ] **T388** — Il launcher di un gioco con accesso via Steam: dopo il login su Steam compare «Aprire «Nome app»?». Con «Apri» si torna al launcher, già collegato. **📸**
- [ ] **T389** — Rifai lo stesso accesso con «Consenti sempre…» spuntato: la volta dopo il launcher si apre senza domanda.
- [ ] **T390** — (Facoltativo) Togli e reinstalla Bitwarden da Impostazioni: VARCO resta aperto.

**Stato:**
- 291 test superati.
- **Provato in VARCO** con il profilo di prova:
  - chrome.windows.create di Bitwarden apre finestrelle separate; chrome.windows.remove le chiude;
  - la richiesta di chiudere la finestra di VARCO viene ignorata;
  - reinstallazione di Bitwarden (2026.11.0) senza chiusure (prima: codice 132);
  - `steam://` dalla pagina e da un riquadro → domanda «Aprire «Steam»?»; «Annulla» non apre niente; «Consenti sempre» viene ricordato;
  - un link verso un'app inesistente → avviso.
- Il salvataggio vero nel tuo vault e il login con il tuo launcher li puoi provare solo tu (T386, T388).

---

## Beta 0.46.1 — Correzione: VARCO si chiudeva su YouTube con il blocco attivo

Installer PC: `dist\VARCO Setup 0.46.1.exe` (con la firma VMP). Contiene anche tutta la 0.46.0 (Bitwarden), qui sotto.

### Cosa cambia
- **Su YouTube, con il blocco in Normale o Compatibile, VARCO si chiudeva da solo**, e di nuovo a ogni riapertura. Il problema era nato con la 0.45.
  - **Causa:** per alcune richieste le liste non bloccano, ma rimandano a un file finto vuoto (un indirizzo `data:`). Se la richiesta era una chiamata in background della pagina (per esempio `googleads…/pagead/id` e `measurement/follow_on` su YouTube), quel rimando faceva andare in crash l'intero browser.
  - **Correzione:** il rimando al file finto resta solo per script, immagini e stili, dove serve perché la pagina non si rompa. Le altre richieste vengono semplicemente bloccate.
- Il controllo degli errori degli script nella pagina usa il modo nuovo di Electron (spariva l'avviso «console-message arguments are deprecated»).

### Test da fare
- [ ] **T383** — Apri YouTube con il blocco in Normale: VARCO resta aperto. Il video parte e le pubblicità sono bloccate.
- [ ] **T384** — Dallo scudo passa YouTube a Compatibile, poi di nuovo a Normale: VARCO non si chiude. Chiudilo e riaprilo con YouTube aperto: parte normalmente.
- [ ] **T385** — Se avevi messo YouTube su «Spento», rimettilo su Normale dallo scudo o da Impostazioni → Blocco annunci → Siti con eccezioni → Togli.

**Stato:**
- 289 test superati.
- **Riprodotto e corretto** su una copia del tuo profilo, senza password né cache, cancellata dopo:
  - prima della correzione si chiudeva dopo 6 secondi, ogni volta;
  - dopo la correzione resta aperto, anche con 4 cambi Compatibile/Normale di fila su YouTube.

---

## Beta 0.46.0 — Bitwarden al posto del gestore delle password

Installer PC: `dist\VARCO Setup 0.46.0.exe` (con la firma VMP).

### Cosa cambia
- **Le password le gestisce Bitwarden.** VARCO fa solo da interfaccia e da ambiente sicuro per l'estensione ufficiale (Chrome Web Store). VARCO:
  - non salva la master password, i segreti di Bitwarden o i dati del Vault;
  - **non apre il Vault web**: vault.bitwarden.com e .eu, da qualunque scheda, link, companion o anteprima, si aprono nel browser di sistema, così i loro cookie non restano in VARCO;
  - tiene le pagine di Bitwarden fuori da **cronologia, schede da riaprire, screenshot e JARVIS**.
- **Le pagine non mandano più a VARCO le password che scrivi.** Lo script della pagina chiede chi gestisce le password: con Bitwarden dice solo che c'è un campo di accesso, senza nessun valore.
- **Impostazioni → Privacy e sicurezza → Bitwarden:**
  - stato e versione dell'estensione;
  - «Installa Bitwarden», con conferma;
  - «Apri Bitwarden»;
  - «Vault web ↗» e «App Bitwarden ↗» (o «Scarica l'app»), tutti e due nel browser di sistema;
  - i workspace con account separati hanno il loro Bitwarden: puoi entrare con un altro account.
- **Ctrl+Shift+L** (anche dalla palette) apre Bitwarden sulla pagina, come cliccare la sua icona nella barra.
- **Pagine di accesso:** se Bitwarden non è installato compare un avviso con «Installa Bitwarden» e «Non chiedere più», una volta per sito. Se è installato ci pensa il suo menu sul campo.
- **Password salvate in VARCO, in sola lettura.** Non ne salva più di nuove e non riempie più i campi. Tre passi:
  1. **«Esporta per Bitwarden…»** crea un CSV nel formato di Bitwarden. Contiene le password in chiaro: cancellalo dopo.
  2. Importa il CSV nel Vault web: Strumenti → Importa dati → «Bitwarden (csv)».
  3. **«Cancella le password di VARCO…»** si attiva solo dopo l'esportazione e chiede conferma.
- **Telefono:** le password non si sincronizzano più. Sul telefono usa l'app Bitwarden. I preferiti continuano a sincronizzarsi.

### Test da fare
- [ ] **T375** — Impostazioni → Privacy e sicurezza: c'è la sezione Bitwarden. Se manca l'estensione, «Installa Bitwarden» chiede conferma e la installa. L'icona compare nella barra. **📸**
- [ ] **T376** — Entra nel tuo account Bitwarden dall'icona, poi apri una pagina di accesso: il menu di Bitwarden sul campo riempie nome e password.
- [ ] **T377** — Ctrl+Shift+L su una pagina apre Bitwarden; di nuovo lo chiude.
- [ ] **T378** — «Esporta per Bitwarden…»: scegli dove salvare il CSV. Importalo nel Vault web (Strumenti → Importa dati → Bitwarden (csv)) e controlla che ci siano tutte. Poi cancella il file.
- [ ] **T379** — «Cancella le password di VARCO…» → conferma: la sezione dice «Nessuna password salvata in VARCO».
- [ ] **T380** — Scrivi vault.bitwarden.com nella barra: si apre nel browser di sistema, con l'avviso. In VARCO non resta nessuna scheda.
- [ ] **T381** — Su una pagina di Bitwarden (es. il popup aperto in una scheda) Ctrl+Shift+S dice che non si fotografa. Chiudendo e riaprendo VARCO la scheda non torna.
- [ ] **T382** — Impostazioni → Telefono: niente più interruttore delle password, c'è la nota su Bitwarden.

**Stato:**
- 288 test superati.
- **Provato in VARCO** con il profilo di prova:
  - Bitwarden 2026.10.2 installato dal Web Store: icona nella barra, popup aperto con Ctrl+Shift+L;
  - su github.com/login il menu di VARCO non compare più;
  - 2 password finte esportate nel CSV giusto (anche con la virgola), cancellate dopo l'esportazione (prima viene rifiutato);
  - Vault web aperto fuori da VARCO, nessuna scheda;
  - screenshot rifiutato sulla pagina di Bitwarden, scheda esclusa da quelle da riaprire;
  - avviso sulle pagine di accesso.
- L'accesso al vault e il riempimento dei campi li puoi provare solo tu, con il tuo account (T376).

---

## Beta 0.45.0 — Blocco annunci: avviso, finestrella dello scudo, liste separate

Installer PC: `dist\VARCO Setup 0.45.0.exe` (con la firma VMP).

### Cosa cambia
- **Avviso quando un sito si rompe:** se il blocco sembra rompere una pagina compare una notifica con 3 scelte. Vale solo per quel sito.
  - **Modalità compatibile**, per questa sessione;
  - **Spegni per 1 ora**;
  - **Tieni i filtri**, e su quel sito non avvisa più.
  
  L'avviso scatta per:
  - 3 caricamenti della stessa pagina in 20 secondi (il «loop» di YouTube);
  - errori degli script del blocco nella pagina;
  - un video di YouTube che dopo 12 secondi non ha caricato niente.
- **Modalità compatibile:** blocca ancora le richieste di pubblicità e tracker, ma non tocca la pagina (niente script iniettati né riquadri nascosti). Lo scudo diventa giallo.
- **Finestrella dello scudo:** cliccando lo scudo accanto all'indirizzo si apre sotto di lui, sopra la pagina. Contiene:
  - pubblicità, tracker, cookie e social bloccati nella pagina;
  - Normale / Compatibile / Spento;
  - la durata: 1 ora, Sessione o Sempre;
  - i 3 più bloccati;
  - i link «Dettagli e permessi» e «Registro e liste».
- **Pannello del sito** (Dettagli e permessi): gli stessi comandi, più l'elenco di tutto quello che è stato bloccato nella pagina, con il tipo.
- **Impostazioni → Blocco annunci** (nuova categoria):
  - **liste separate**, ognuna con le sue regole, che accendi e spegni senza riscaricarle: Pubblicità, Tracker, Banner dei cookie, Social e fastidi (spenta all'inizio), Correzioni per siti;
  - **aggiornamenti verificati**, automatici ogni 7 giorni (si possono spegnere) e «Aggiorna ora». Le liste nuove si usano solo se:
    - arrivano dagli indirizzi delle liste;
    - ogni lista si legge senza errori;
    - nessun tipo perde più di metà delle regole.
    
    Se qualcosa non va, l'aggiornamento viene scartato e resta in uso la versione di prima. **«Torna alle liste di prima»** usa la copia di scorta;
  - **siti con eccezioni**, con il modo e la scadenza, e «Togli»;
  - **registro locale**: gli ultimi 2.000 elementi bloccati, gli avvisi e i cambi, con i filtri per tipo. Resta solo sul PC, niente in incognito, e dopo 7 giorni si cancella da solo.
- Le eccezioni di prima (siti con il blocco spento) restano, come «Spento · sempre».

### Test da fare
- [ ] **T366** — Al primo avvio dopo l'aggiornamento: Impostazioni → Blocco annunci dice «Liste del …, verificate» con le regole per ogni lista. **📸**
- [ ] **T367** — Apri un sito di notizie e clicca lo scudo: la finestrella mostra pubblicità, tracker e cookie bloccati e i più bloccati. **📸**
- [ ] **T368** — Nella finestrella scegli «Compatibile»: la pagina si ricarica, lo scudo diventa giallo e compaiono le durate (Sessione già scelta).
- [ ] **T369** — «Spento» → «1 ora»: in Impostazioni → Siti con eccezioni c'è «Spento · fino alle …». «Togli» rimette il blocco normale.
- [ ] **T370** — Ricarica la stessa pagina 3 volte di fila: compare l'avviso con le 3 scelte. «Tieni i filtri»: non ricompare più, e il sito è in «Siti con eccezioni» con «Riattiva gli avvisi».
- [ ] **T371** — YouTube: se un video non parte, compare l'avviso. «Modalità compatibile» fa partire il video.
- [ ] **T372** — Spegni «Banner dei cookie» e ricarica un sito con il banner: il banner torna. Riaccendi.
- [ ] **T373** — «Aggiorna ora»: dice «Liste aggiornate e verificate». Poi compare «Torna alle liste del …».
- [ ] **T374** — Registro: «Mostra il registro», i filtri Pubblicità, Tracker, Avvisi; «Svuota» lo svuota.

**Stato:**
- 286 test superati.
- **Provato in VARCO** con il profilo di prova:
  - primo avvio: liste scaricate e verificate (pubblicità 102.162, tracker 57.078, cookie 30.143, social 3.582, correzioni 2.678);
  - corriere.it bloccato in normale (1 pubblicità, 13 tracker, 1 cookie), compatibile e spento;
  - eccezione «fino alle …» e ritorno al normale;
  - 3 ricariche → avviso registrato;
  - finestrella: cambio di modalità e apertura delle impostazioni;
  - impostazioni e registro con i filtri.
- In questo ambiente il livello sopra la pagina non viene catturato: la finestrella l'ho controllata a parte, con gli stessi file.

---

## Beta 0.44.0 — Screenshot: annota, organizza, manda al progetto

Installer PC: `dist\VARCO Setup 0.44.0.exe` (con la firma VMP).

### Cosa cambia
- **Annotare prima di salvare:** nell'anteprima dopo lo scatto c'è una barra con:
  - **Freccia, Riquadro, Evidenzia, Testo** (Invio per metterlo);
  - **Ritaglia** (trascini l'area da tenere);
  - 5 colori;
  - Annulla e Rifai (Ctrl+Z, Ctrl+Y).
  
  Qualsiasi azione usa l'immagine annotata, anche negli appunti.
- **Nome e note:** il nome proposto è il titolo della pagina e lo puoi cambiare. Le note restano nel riferimento del progetto.
- **Azioni sempre disponibili:**
  - **Copia** (anche Ctrl+C);
  - **Download**: va in `Download\Screenshot VARCO\<data>\<nome>.png`;
  - **Salva come…**;
  - **Visualizza**: apre il visualizzatore in una scheda;
  - **Al telefono**: manda l'indirizzo della pagina al telefono collegato. Mandare l'immagine arriverà con l'app per il telefono.
- **Se il workspace ha un progetto o un gioco**, compare la sezione «Progetto · nome» (o «Gioco · nome»):
  - **Salva qui**: salva nella cartella delle immagini del progetto come `2026-11-19 Nome.png`;
  - **In una nota**: crea nella board una nota con titolo, indirizzo e note, collegata allo screenshot;
  - **Allega** a un'attività della board: nell'elenco delle attività compare 📎 con il numero, e cliccandolo vedi le immagini;
  - **Referenza** con una categoria (3D, Video, Game design, UI… o una tua): lo screenshot va nell'area «Referenze» della board, che VARCO crea se non c'è, con la categoria accanto.
- **Riferimento nel progetto:** ogni salvataggio fatto in un workspace con progetto lascia una riga in `riferimenti.json`, nella cartella delle immagini. La riga contiene data, indirizzo, titolo della pagina, note, file e azione.

### Test da fare
- [ ] **T358** — Fai uno screenshot e disegna una freccia, un riquadro, un testo; Annulla e Rifai funzionano. Copia: negli appunti c'è l'immagine annotata. **📸**
- [ ] **T359** — Ritaglia una parte, poi Download: il file è in `Download\Screenshot VARCO\<data>` con il nome che hai scritto, e si vede ritagliato.
- [ ] **T360** — In un workspace con progetto: scrivi una nota e premi «Salva qui». Il file `<data> <nome>.png` è nella cartella delle immagini del progetto e `riferimenti.json` ha la riga con le note.
- [ ] **T361** — «Allega» a un'attività: nella pagina del progetto l'attività mostra 📎 1, e cliccandolo vedi l'immagine. **📸**
- [ ] **T362** — «Referenza» con la categoria «Game design»: nella board compare l'area «Referenze» con lo screenshot e la nota della categoria.
- [ ] **T363** — «In una nota»: nella board c'è una nota collegata allo screenshot.
- [ ] **T364** — In un workspace di un gioco la sezione si chiama «Gioco · nome» e salva nelle catture del gioco.
- [ ] **T365** — In un workspace senza progetto la sezione progetto non compare. Download e Copia funzionano lo stesso.

**Stato:**
- 281 test superati.
- **Provato in VARCO** con il profilo di prova:
  - anteprima con freccia ed evidenziazione → il file salvato le contiene;
  - «Salva qui» → `2026-11-19 Esempio dominio.png` e il riferimento con le note;
  - allegato all'attività, area «Referenze» creata, nota collegata;
  - Download nella cartella con la data (cartella di prova poi tolta);
  - visualizzatore aperto;
  - telefono non collegato → messaggio chiaro.
- In questo ambiente la cattura della pagina non disegnava (schermo non attivo), quindi l'immagine di prova è stata messa a mano. Lo scatto vero non è cambiato rispetto alla 0.43.

---

## Beta 0.43.5 — Link che mostrano la pagina e companion con pagine libere

Installer PC: `dist\VARCO Setup 0.43.5.exe` (con la firma VMP).

### Cosa cambia
- **Nel companion la pagina si cambia:**
  - **«+»** apre un altro link rapido (resta nel preset per la prossima volta) oppure un indirizzo o una ricerca qualsiasi (solo per ora);
  - **×** su una scheda la toglie;
  - **indietro, avanti, ricarica**;
  - **«apri in VARCO»** porta la pagina in una scheda e ci va;
  - navigando dentro una pagina resti dove sei: non torna più all'indirizzo di partenza.
- **I riquadri «Link» mostrano la pagina vera:** una foto della pagina, fatta con i tuoi accessi del workspace e rifatta ogni giorno (↻ per rifarla subito). Cliccandola si apre la pagina.
  - Puoi scrivere solo «sito.com»: diventa https://sito.com.
  - Le foto stanno in `miniature/`, nella cartella delle board.
- **Link rapidi:** passando sopra un link compare l'anteprima della pagina vera, come nella Home.
- **«Apri in una scheda» ti porta lì**, dalla pagina del progetto, dalla pagina del gioco e dal companion. Prima nella pagina del gioco la scheda si apriva nel workspace del gioco senza mostrarla.
- **Correzione:** mentre scrivevi nelle note o in un riquadro, dopo ogni salvataggio la tela si ricaricava da sola e poteva farti perdere il punto in cui scrivevi. Ora non succede più.

### Test da fare
- [ ] **T351** — Companion esteso → «+» → scrivi un indirizzo: si apre come scheda del companion; × la toglie. **📸**
- [ ] **T352** — Companion → «+» → un link rapido: compare tra le schede e resta la prossima volta che usi quel preset.
- [ ] **T353** — Nel companion clicca un link dentro la pagina, poi «indietro»: torni alla pagina di prima; «apri in VARCO» apre la scheda e ti porta lì.
- [ ] **T354** — Pagina del progetto → Aggiungi → Link → scrivi un sito: dopo qualche secondo il riquadro mostra la foto della pagina. **📸**
- [ ] **T355** — «Apri in una scheda» dal riquadro Link e da un link rapido: la scheda si apre ed è quella in vista.
- [ ] **T356** — Passa sopra un link rapido: compare l'anteprima della pagina.
- [ ] **T357** — Scrivi a lungo nelle note della pagina del progetto: il cursore resta dove scrivi.

**Stato:**
- 280 test superati.
- **Provato in VARCO** con il profilo di prova:
  - riquadro Link con «example.com» → foto della pagina vera;
  - «Apri in una scheda» → si apre ed è la scheda attiva;
  - companion: indirizzo aperto come pagina, poi tolto;
  - il fuoco nelle note resta dopo il salvataggio.
- **Non provati:** l'anteprima al passaggio del mouse sui link rapidi, avanti e indietro dentro il companion, l'installer.

---

## Beta 0.43.4 — Companion compatto (0.43, fase D)

Installer PC: `dist\VARCO Setup 0.43.4.exe` (con la firma VMP). Chiude la 0.43 «workbench».

### Cosa cambia
- **Il companion diventa una finestra compatta accanto al gioco**: niente barre del browser, stile Strumento con i colori del tema.
  - Testata: nome del gioco, preset in uso (cliccandolo lo cambi), striscia ↔ estesa, sempre in primo piano, pagina del gioco, chiudi.
  - **Striscia:** solo i widget. In fondo ci sono i pulsanti delle pagine del preset.
  - **Estesa:** widget a sinistra, una pagina web alla volta a destra (i siti «Apri» del preset), con schede. Le pagine usano gli account del workspace del gioco.
- **Widget presi dalla board del gioco**, aggiornati nei due sensi: partita (tempo e barra), timer (avvio e pausa), obiettivi (spunte), note tattiche, ultime catture, link rapidi.
- **Sopra il gioco:**
  - trasparenza regolabile, piena quando ci passi sopra col mouse;
  - **attraversabile:** i clic vanno al gioco;
  - **Ctrl+Shift+G** lo mostra o nasconde, e se è attraversabile lo rende di nuovo usabile.
  - Funziona con i giochi in finestra o a schermo intero senza bordi.
- **«Che partita è?» dentro il companion** quando il gioco parte: tasti 1–4, e dopo 10 s resta l'ultimo preset. Il companion si sistema da solo: widget, misura, lato, larghezza, trasparenza.
- **Un companion per ogni preset:** pagina del gioco → Preset → «Modifica i preset…» → sezione «Companion compatto» (widget, misura, lato, larghezza, trasparenza, primo piano, attraversabile).
  - Di partenza: Con amici (striscia), Competitivo (striscia trasparente e attraversabile), Streaming (estesa), Da solo (estesa).
- **Nel modulo del gioco (pannello Giochi), «Companion»:** compatto (predefinito) oppure la finestra di VARCO di prima. «Prova» apre quello scelto.
- **Sempre in primo piano funziona davvero:** su Windows il livello di prima veniva ignorato; il companion compatto usa quello che resta sopra i giochi.

### Test da fare
- [ ] **T343** — Pannello Giochi → «Prova»: si apre il companion compatto sul monitor del gioco, dal lato e con la larghezza del preset. **📸**
- [ ] **T344** — Avvia il gioco: nel companion compare «Che partita è?»; premi 4 (Da solo): diventa esteso con la prima pagina del preset.
- [ ] **T345** — Togli il mouse dal companion: diventa trasparente; ripassaci sopra: torna pieno.
- [ ] **T346** — Preset «Competitivo» (attraversabile): clicca sul companion e il clic va al gioco; Ctrl+Shift+G e lo puoi usare.
- [ ] **T347** — Ctrl+Shift+G mentre giochi (senza bordi): il companion si nasconde e ricompare.
- [ ] **T348** — Spunta un obiettivo nel companion: nella pagina del gioco risulta spuntato (e viceversa).
- [ ] **T349** — Pagina del gioco → Preset → «Modifica i preset…» → togli un widget e passa a «Estesa»: il companion cambia subito.
- [ ] **T350** — Nel modulo del gioco scegli «Finestra di VARCO»: «Prova» riapre la finestra completa di prima.

**Stato:**
- 280 test superati (1 nuovo: companion per preset; aggiornati quelli della partita e del gioco).
- **Provato in VARCO** con un gioco finto:
  - «Prova» apre il companion compatto (lato destro, 22%, trasparenza 85%);
  - partita iniziata → «Che partita è?»; tasto 4 → estesa con la pagina di Mapgenie caricata;
  - preset Competitivo → trasparenza 65% e attraversabile;
  - la scorciatoia è registrata.
- **Non provati:** sopra un gioco vero e la scorciatoia premuta davvero mentre si gioca, l'installer.

---

## Beta 0.43.3 — Pagina del gioco, partite e board (0.43, fase D)

Installer PC: `dist\VARCO Setup 0.43.3.exe` (con la firma VMP). Segue il companion configurabile (0.43.4).

### Cosa cambia
- **Pagina del gioco** (pannello Giochi → «Pagina», oppure F1 → «Pagina di …»):
  - la stessa tela della pagina del progetto, per qualsiasi gioco;
  - **scheda del gioco:** in esecuzione o no, board e preset della partita, monitor del companion, barra della partita a tacche, tempo della partita, totale della board, partite e obiettivi;
  - **obiettivi**, **timer** (conto alla rovescia oppure «fino a» un giorno e un'ora, per esempio il reset settimanale), **note tattiche**;
  - **catture** (screenshot e clip), **configurazione** (righe libere voce → valore: personaggio, classe, agente, seme…);
  - **storico partite** e **link rapidi**.
- **Partite:**
  - quando il gioco parte (rilevamento dei giochi) inizia la partita sulla board aperta, con l'ultimo preset;
  - un avviso, nel companion se c'è, lascia cambiare preset: si aprono i suoi siti;
  - senza rilevamento si usa «Inizia partita» / «Chiudi partita» dalla scheda.
- **Fine partita:**
  - nella pagina del gioco compare il riepilogo: durata, preset, catture fatte nel frattempo (Xbox Game Bar, Steam, NVIDIA) da scegliere, «Com'è andata?», obiettivi fatti;
  - «Aggiungi allo storico» copia le catture scelte in `catture/` e scrive anche `sessioni/<data>.md`, leggibile fuori da VARCO;
  - si può anche «Non salvare» o rimandare con «Dopo».
- **La board non si perde quando chiudi il gioco.** Lo storico si apre in un pannello a lato: totali, elenco delle partite e dettaglio di ognuna.
- **Preset uguali per tutti i giochi e modificabili:**
  - di partenza: Con amici, Competitivo, Streaming, Da solo;
  - per ognuno: nome, icona, siti da aprire, companion, timer, note, clip;
  - si possono aggiungere o togliere.
- **Più board (anche per i progetti):**
  - pulsante «Board» nella testata: una board per ogni run, stagione o mondo (o fase di lavoro nei progetti);
  - rinomina, duplica, archivia, elimina;
  - «Nuova board» parte dalla stessa disposizione (contenuti vuoti), da una board pulita o da una copia completa.
- **Più personalizzabile (giochi e progetti):**
  - **etichette** di attività e obiettivi: colorate, si cambiano con un clic, si gestiscono (nome, colore, nuove, elimina) e valgono per tutte le board;
  - **link rapidi:** aggiungi, modifica, togli; si aprono in pannello, scheda o companion; possono andare nel dock.
- **Dove si salva:**
  - progetto: `.varco/boards.json` e `.varco/boards/`. La pagina della 0.43.2 diventa da sola la board «Principale», note comprese;
  - gioco: la cartella del workspace del gioco (`.varco/`), altrimenti `Documenti\VARCO\Giochi\<nome del gioco>`.

### Test da fare
- [ ] **T334** — Pannello Giochi → «Pagina» su un gioco: si apre la scheda con il nome del gioco e la tela. **📸**
- [ ] **T335** — Avvia il gioco con il rilevamento acceso: nella scheda compare «In gioco», e nel companion l'avviso con i preset; scegline uno e si aprono i suoi siti.
- [ ] **T336** — Fai uno screenshot con Xbox Game Bar (Win+Alt+Stamp), poi chiudi il gioco: nella pagina compare «Partita finita» con la cattura; «Aggiungi allo storico» → la partita è nello storico e c'è `sessioni/<data>.md`.
- [ ] **T337** — Riapri la pagina del gioco dopo averlo chiuso: obiettivi, note, timer e disposizione sono come li avevi lasciati.
- [ ] **T338** — «Board» → «Nuova board» con la stessa disposizione: riquadri uguali, obiettivi e storico vuoti; torna alla prima dall'elenco.
- [ ] **T339** — Clic su un'etichetta di un obiettivo → cambia; «Gestisci le etichette» → rinomina e cambia colore. **📸**
- [ ] **T340** — Link rapidi: aggiungi un link come «Pannello» e mettilo nel dock; cliccalo: si apre come pannello web.
- [ ] **T341** — Preset → «Modifica i preset…»: cambia i siti di «Con amici» e crea un preset nuovo.
- [ ] **T342** — Pagina del progetto di un progetto della 0.43.2: c'è la board «Principale» con le attività e le note di prima.

**Stato:**
- 279 test superati (5 nuovi sulle board: elenco, partita in corso e da salvare, nuove board, storico e riepilogo, catture e link suggeriti; aggiornato quello delle etichette).
- **Provato in VARCO** con un profilo di prova:
  - migrazione della pagina 0.43.2 nella board «Principale» (etichette di partenza, link dai pannelli consigliati);
  - nuova board con la stessa disposizione e ritorno alla prima;
  - pagina di un gioco finto;
  - partita iniziata a mano, poi chiusa: riepilogo, storico, `sessioni/2026-11-18.md`;
  - editor delle etichette e collezione delle board.
- **Non provati:** il rilevamento con un gioco vero, le catture di Game Bar / Steam / NVIDIA (nessuna nella prova), l'avviso nel companion, l'installer.

---

## Beta 0.43.2 — Pagina del progetto (0.43, fase C)

Installer PC: `dist\VARCO Setup 0.43.2.exe` (con la firma VMP). Segue la sessione di gioco (0.43.3).

### Cosa cambia
- **Ogni progetto ha la sua pagina**, una scheda come la Home e le Impostazioni:
  - si apre dal pannello Progetto → **«Apri la pagina del progetto»**;
  - oppure dal command center (F1) → «Apri la pagina del progetto».
- **Tela libera:**
  - i riquadri si mettono dove vuoi, anche lontani: li sposti dalla testata e li ridimensioni dall'angolo;
  - si agganciano ai puntini (l'aggancio si toglie dalla barra a sinistra);
  - rotellina per muoverti, Ctrl+rotellina per lo zoom, Spazio o la manina per trascinare la tela.
- **Collegamenti (fili):**
  - passando sopra un riquadro compaiono 4 prese, una per lato: trascini da una presa a un altro riquadro;
  - oppure usi lo strumento Collega (C): clic su un riquadro, poi sull'altro;
  - cliccando un filo gli dai un'etichetta, cambi colore, inverti il verso o lo togli.
- **Rilasci il filo sul vuoto → menu «Cosa vuoi creare?»** (si può scrivere per cercare):
  - contenuti: nota, screenshot del progetto, screenshot dal PC, file, link;
  - contenitori: cartella screenshot, file recenti, attività, risorse, cronologia, note, stato. Se uno è già sulla tela, il menu lo collega invece di crearne un altro.
- **Riquadri con i dati veri del progetto:**
  - **Stato:** server (fase, indirizzo, rete, porte), ultimo errore, copertina (uno screenshot), errori, attività fatte, comandi attivi, file cambiati oggi.
  - **Attività:** spunta, elimina, aggiungi con un'etichetta (Bug, UI, Codice, Arte, Build, Altro).
  - **Screenshot:** galleria. Carichi le immagini col + o trascinandole, e con «Copertina» ne scegli una per lo stato.
  - **File recenti:** un clic apre il file.
  - **Cronologia:** server, file modificati, screenshot, attività fatte.
  - **Note** e **Risorse:** risorse del workspace, pannelli consigliati, repository.
  - **Nodi singoli quanti ne vuoi:** nota, screenshot, link, file. Le miniature della galleria e i file recenti si trascinano fuori e diventano riquadri già collegati.
- **Aree:** rettangoli con il nome su un nastro adesivo. Spostando l'area si spostano anche i riquadri che contiene.
- **Per ritrovare l'ordine:**
  - passando sopra un riquadro si accendono quelli collegati;
  - «Concentrati» inquadra il riquadro scelto con i suoi collegati;
  - minimappa nel dock (un clic ti porta lì);
  - filtri Tutto / Lavoro / Media / Collegamenti;
  - scorciatoie V, H, C, N, F.
- **Dock:** anteprima e azioni rapide del tipo di progetto (es. Avvia Unity, Build, Log).
- **Si salva tutto nella cartella del progetto**, quindi viaggia con git:
  - `.varco/pagina.json` contiene riquadri, fili, aree e attività;
  - `.varco/note.md` contiene le note;
  - `.varco/screenshot/` contiene le immagini.
  - Se il file cambia da fuori (es. git pull), la pagina si ricarica.
- **Stile «Strumento»** (preso dalla board Pinterest):
  - grafite opaca, colori pieni per gli stati, numeri grossi, fili come cavi con la spina;
  - **segue il tema di VARCO:** accento, secondo colore, sfondo, modalità scura / chiara / OLED;
  - errore, attenzione e «riuscito» restano sempre arancio, giallo e lime.

### Test da fare
- [ ] **T325** — Pannello Progetto → «Apri la pagina del progetto»: si apre la scheda con il nome della cartella e la tela con i riquadri. **📸**
- [ ] **T326** — Sposta un riquadro, ridimensionane un altro, chiudi e riapri VARCO: tutto è dove l'avevi lasciato.
- [ ] **T327** — Trascina da una presa a un altro riquadro: compare il cavo. Cliccalo e scrivi un'etichetta.
- [ ] **T328** — Trascina da una presa sul vuoto: si apre «Cosa vuoi creare?». Scegli «Screenshot dal PC»: l'immagine finisce in .varco/screenshot ed è già collegata.
- [ ] **T329** — Aggiungi un'attività e spuntala: nello stato «Attività» sale la percentuale, in Cronologia compare «Fatta: …».
- [ ] **T330** — Crea un'area attorno a due riquadri e spostala: i riquadri vengono con lei.
- [ ] **T331** — Cambia tema nelle Impostazioni (es. Lime, poi modalità chiara): la pagina cambia colori subito. **📸**
- [ ] **T332** — Avvia il server del progetto: lo stato passa a «Pronto» con l'indirizzo, e «Apri anteprima» apre la pagina.
- [ ] **T333** — Scrivi un indirizzo nella barra mentre sei sulla pagina del progetto: si apre una scheda nuova e la pagina resta.

**Stato:**
- 274 test superati (4 nuovi: controllo della pagina salvata, disposizione iniziale, nomi e percorsi sicuri, colori di Strumento in tutti i 23 temi e nelle 3 modalità).
- **Provato in VARCO** con un profilo di prova:
  - apertura della pagina;
  - attività, nota e screenshot salvati in .varco;
  - filo rilasciato sul vuoto → menu → screenshot collegato e salvato;
  - cambio di tema (Ember scuro → Lime chiaro).
- **Non provati:** l'installer e le immagini trascinate da Esplora file (provato il caricamento dalla cornice).
- I caratteri sono quelli di VARCO (Impostazioni → carattere) e Cascadia Mono per le etichette, già presenti in Windows: niente da scaricare.

---

## Beta 0.43.1 — Tipi di progetto (0.43, fase B)

Installer PC: `dist\VARCO Setup 0.43.1.exe` (con la firma VMP). Seguono la pagina del progetto (0.43.2) e la sessione di gioco (0.43.3).

### Cosa cambia
- **Ogni progetto ha un tipo**, che cambia azioni rapide, pannelli consigliati e file importanti (pannello Progetto → «Tipo di progetto»):
  - **Web e app** — anteprima, editor, build, repository;
  - **Game dev** — avvia il motore, apri repo, build, log ed errori;
  - **3D** — apri Blender (l’ultimo .blend), cartella asset, render, reference;
  - **Video** — apri progetto (l’ultimo Premiere/DaVinci/…), footage, export, musica;
  - **Musica** — apri la DAW (l’ultimo progetto FL Studio/Ableton/Reaper/…), sample, testi, mix;
  - **Studio** — apri PDF, appunti, bibliografia, tesi;
  - **Gaming** — wiki, build, Discord, stream (dai siti del gioco collegato).
- **VARCO propone il tipo guardando la cartella:** Unity (anche in una sottocartella), Unreal, Godot, package.json/Gradle/.sln/pyproject, .blend e HDRI, progetti di montaggio, DAW, PDF e bibliografia; un workspace collegato a un gioco è «Gaming». Provato sulle cartelle di C:\Projects: riconosciute tutte tranne quelle di soli dati (lì scegli tu).
- **Lo scegli tu:** la scelta si salva in **`.varco/project.json` dentro la cartella del progetto**, così viaggia con il progetto (e con git).
- **Unity si apre con l’editor della versione giusta** (letta da ProjectSettings/ProjectVersion.txt; se non c’è, Unity Hub). «Log ed errori» apre l’Editor.log di Unity (o i log di Unreal) nel visualizzatore di VARCO.
- **Apri repo** apre il repository remoto (da .git/config, senza credenziali nell’indirizzo).
- **Pannelli consigliati** del tipo (es. 3D → ArtStation, Pinterest, YouTube, Poly Haven): un clic e diventano pannelli web.
- **File importanti a gruppi** (es. Scene / Script / Asset, Texture / Render, MIDI / Stems / Export) e **modificati di recente**: un clic e si aprono.
- Funziona anche **senza progetto.browser.json** (serve solo per i comandi, ora facoltativo per i progetti non web).

### Test da fare
- [ ] **T319** — Collega la cartella di un progetto Unity: tipo «Game dev» proposto, «Avvia Unity» apre l’editor della versione del progetto. **📸**
- [ ] **T320** — «Log ed errori» su un progetto Unity: si apre l’Editor.log.
- [ ] **T321** — Una cartella con un .blend: «Apri Blender» apre l’ultimo file; «Render» apre la cartella dei render.
- [ ] **T322** — Cambia il tipo dal menu: in .varco/project.json c’è il tipo, e riaprendo VARCO resta quello.
- [ ] **T323** — «＋ Pinterest» tra i pannelli consigliati: diventa un pannello web.
- [ ] **T324** — «Apri repo» su un progetto con git: si apre la pagina GitHub del repository.

**Stato:**
- 270 test superati (5 nuovi: riconoscimento dei tipi, file importanti, cartelle, versione di Unity, repository).
- **Provato in VARCO** su C:\Projects\Car_Highway (3D proposto, azioni, pannelli, 190 texture e 182 render a gruppi) e sul cambio di tipo in una cartella di prova (.varco/project.json scritto, azioni della musica). Riconoscimento provato su tutte le cartelle di C:\Projects.
- **Non provati** (aprono programmi sul PC): l’avvio di Unity/Blender/DAW, l’Editor.log, l’installer.

---

## Beta 0.43.0 — Dev server affidabili e companion sul monitor giusto (0.43, fase A)

Installer PC: `dist\VARCO Setup 0.43.0.exe` (con la firma VMP). Prima parte della 0.43 (workbench): seguono i tipi di progetto (0.43.1), la pagina del progetto (0.43.2) e la sessione di gioco (0.43.3).

### Cosa cambia — dev server
- **VARCO osserva il server invece di aprire un indirizzo fisso:** avvio → legge il log → trova indirizzo e porta → **aspetta che risponda** → apre la pagina. Mai più la pagina aperta prima che il server sia pronto.
- **Indirizzo trovato in due modi:**
  - dal log, per Vite, Next.js, webpack, Angular, Astro, Python, Django, Flask, Rails, PHP, Hugo, Express («listening on port 3000»), anche con i colori del terminale;
  - **chiedendo a Windows su quali porte ascolta** il processo e i suoi figli: funziona anche se il server **non stampa niente** o **usa un’altra porta**.
- **Più indirizzi:** si apre quello locale (0.0.0.0 diventa localhost); quello di rete si vede a parte («Dalla rete (telefono)»).
- **Server che cambia porta da solo** (es. «Port 5173 is in use, trying another one»): VARCO segue il nuovo indirizzo.
- **Comando che finisce ma lascia il server acceso** (processo staccato): VARCO lo ritrova e «Ferma» lo spegne davvero.
- **Una scheda di anteprima per progetto:** si ricarica invece di aprirne una nuova; se il server cambia porta, la scheda va al nuovo indirizzo restando sulla stessa pagina.
- **Stato sempre visibile** nel pannello del progetto: Avvio… → In attesa di localhost:5173… → **Pronto** (pallino verde) / **Errore** con il motivo.
- **Errori riconosciuti:** porta occupata («la porta 3000 è usata da node.exe»), programma non installato, dipendenze mancanti (npm install), script inesistente, errore di compilazione (il server resta acceso).
- **Pulsanti:** Apri anteprima (se il server è spento lo avvia e apre la pagina quando risponde; se si sta avviando la apre appena è pronto), Riavvia, Ferma, Termina tutto, Apri cartella, Modifica file; Riavvia anche su ogni comando.
- Un comando che non è un server (build, script) dopo qualche secondo dice «In esecuzione» invece di restare su «Avvio…».

### Cosa cambia — posizione delle finestre (bug del companion)
- **Il bug:** il companion si apriva sull’ultimo monitor usato da VARCO. Succedeva perché il monitor era salvato solo con l’id di Electron, che su Windows **cambia** (riavvio, driver, monitor ricollegato): non trovandolo, la finestra nasceva accanto all’ultima finestra di VARCO.
- **Ora il monitor si riconosce dall’impronta** (id, nome, risoluzione, posizione): provato con 3 monitor e un id cambiato, il companion va comunque sul monitor giusto e l’id si aggiorna da solo.
- **Monitor scollegato → principale.** Il companion **non eredita mai** la posizione dell’ultima finestra di VARCO.
- **Per ogni gioco:** monitor, **lato dello schermo** (tutto, metà sinistra/destra/alto/basso, centro) e **dimensione** (25–100%). «Dove l’hai lasciato l’ultima volta» ricorda davvero la posizione del companion.
- **Dal companion, nella palette (F1):** «Apri sempre qui», «Sposta sull’altro monitor», «Ricorda la posizione».
- **Impostazioni → Companion dei giochi:** monitor, lato e dimensione predefiniti per i giochi senza un monitor scelto.

### Test da fare
- [ ] **T311** — Un progetto Vite o Next: Apri anteprima con il server spento. Lo stato passa da Avvio… a In attesa… a Pronto e la pagina si apre solo allora. **📸**
- [ ] **T312** — Avvia due volte lo stesso server (la seconda trova la porta occupata): il secondo segue la nuova porta, oppure l’errore dice chi usa la porta.
- [ ] **T313** — Riavvia: la stessa scheda di anteprima si ricarica, nessuna scheda nuova.
- [ ] **T314** — Un server che non scrive l’indirizzo nel log: VARCO lo trova dalle porte.
- [ ] **T315** — Ferma / Termina tutto: nessun node.exe resta acceso (Gestione attività).
- [ ] **T316** — Companion di Destiny 2 su un monitor scelto, metà destra: si apre lì anche se usavi VARCO su un altro monitor. **📸**
- [ ] **T317** — Dal companion: F1 → «Sposta sull’altro monitor», chiudi, riapri il gioco: si apre sul nuovo monitor.
- [ ] **T318** — Impostazioni → Companion dei giochi: cambia la posizione predefinita e prova un gioco senza monitor scelto.

**Stato:**
- 265 test superati (16 nuovi: indirizzi dai log di 12 tool, porte, errori, stati; monitor per impronta, lato e dimensione, monitor scollegato, «Apri sempre qui»).
- **Provato in VARCO** con un progetto di prova: server senza indirizzo nel log che risponde dopo 3 s (trovato dalla porta, scheda aperta al momento giusto), server che cambia porta (5790 → 5791, con indirizzo di rete), comando che finisce lasciando il server acceso (trovato, «Ferma» lo spegne). Companion con i 3 monitor veri del PC e un id cambiato: monitor giusto, metà destra; monitor scollegato → principale.
- **Non provati:** un progetto Next/Vite vero, HTTPS locale, l’installer.

---

## Beta 0.42 — Tutorial: setup, tour e suggerimenti

Installer PC: `dist\VARCO Setup 0.42.0.exe` (con la firma VMP). Il telefono non cambia.

### Cosa cambia
- **Una visita guidata sui pulsanti veri** (stile «Riflettore», scelto negli esempi): tutto in penombra tranne il pulsante di cui si parla, che resta cliccabile. Accanto una scheda con il passo, la freccia, i pallini di avanzamento, Indietro / Avanti, «Non mostrare più» e la ×.
- **Primo avvio (~60 s), 7 passi:** benvenuto, workspace, tema (i colori nella scheda, si applicano subito), telefono, JARVIS, preferiti, fine. Parte da solo **solo al primo avvio** di un profilo nuovo, una volta.
- **Tour completo (3–5 min), 8 passi, un concetto ciascuno:** VARCO, Workspace, Palette (F1), Fast link (launcher), Progetti, Pannelli, Giochi, Sicurezza («usa l’incognito e un password manager esterno»).
- **L’azione vera completa il passo:** cliccare il pulsante evidenziato, premere F1, aprire il launcher. Il pulsante della scheda fa la stessa cosa (es. «Apri Telefono» apre Impostazioni → Telefono). «Avanti» c’è sempre: non blocca mai.
- **Pulsanti fuori vista:** se la barra laterale è lunga, scorre da sola fino al pulsante (Progetti, Giochi, Impostazioni…).
- **Si chiude in ogni momento** con `Esc` o la ×, e **riprende dal passo dove eri**. `←` `→` passano da un passo all’altro.
- **Suggerimenti della prima volta**, una volta sola ciascuno: palette, Progetti, Pannelli, Giochi, link rapidi della Home. «Capito» o «Non mostrare più suggerimenti».
- **«Non mostrare più» rispettato al 100%:** niente setup, tour né suggerimenti finché non li riapri tu.
- **Impostazioni → Sistema → Guida:** «Ripeti il tour», «Apri il setup», «Riprendi il tour (passo N)» se l’hai lasciato a metà, e l’interruttore dei suggerimenti.
- Durante il tour la pagina web è nascosta e al suo posto c’è la sua foto, come con il command center: così il riflettore copre anche lei.

### Test da fare
- [ ] **T303** — Installa su un profilo nuovo (o cancella i dati): al primo avvio parte il setup. Riavvia senza finirlo: non riparte da solo. **📸**
- [ ] **T304** — Setup: scegli un tema nella scheda, si applica subito e il tour prende il suo colore.
- [ ] **T305** — Impostazioni → Guida → Ripeti il tour: al passo Palette premi F1, il passo si spunta; chiudi la palette e il tour riprende.
- [ ] **T306** — Al passo Fast link apri il launcher con la sua scorciatoia: il passo si spunta.
- [ ] **T307** — Al passo Giochi (finestra non massimizzata): la barra laterale scorre fino a Giochi e il riflettore è sul pulsante giusto. **📸**
- [ ] **T308** — `Esc` a metà tour: in Impostazioni → Guida compare «Riprendi il tour (passo N di 8)» e riparte da lì; «Ripeti il tour» ricomincia da capo.
- [ ] **T309** — Primo clic su Progetti: compare il suggerimento, una volta sola.
- [ ] **T310** — «Non mostrare più»: nessun suggerimento né tour finché non premi Ripeti il tour.

**Stato:**
- 255 test superati (6 nuovi per passi, primo avvio, progresso, «Non mostrare più», suggerimenti).
- **Provato in VARCO** con un profilo nuovo: il setup parte da solo, il tema Ember si applica, `Esc` chiude e salva il passo, la pagina torna. Tour completo: F1 spunta il passo Palette e il tour riprende dopo la palette; la barra laterale scorre fino a Giochi e Impostazioni; il clic vero su Giochi completa il passo; suggerimento di Progetti una volta sola; «Non mostrare più» spegne tutto. Sezione Guida nelle Impostazioni.
- **Non provati:** il passo del launcher con la scorciatoia premuta davvero, tema chiaro e OLED, l’installer.

---

## Beta 0.41 — Suggerimenti nuovi nella barra degli indirizzi e nella Home

Installer PC: `dist\VARCO Setup 0.41.0.exe` (con la firma VMP). Il telefono non cambia.

### Cosa cambia
- **Ogni posto fa una cosa sola.** La barra degli indirizzi e la ricerca della Home suggeriscono **solo il web**, come un browser: indirizzi, siti e ricerche. App, progetti e comandi restano nel launcher e nel command center. (Il `>` nella barra per i comandi c'è ancora.)
- **Il risultato migliore in evidenza** (impaginazione V3 scelta negli esempi):
  - in alto il sito con le sue **pagine principali** (es. Epic Games → Negozio, Giochi gratis, Libreria) e le azioni: Apri, Nuova scheda, Cerca sul sito…, Copia il link;
  - `Tab` passa tra le azioni, `Invio` esegue quella scelta, `Ctrl+Invio` apre in una nuova scheda;
  - sotto le **linguette** Tutto · Indirizzi (o Siti) · Ricerche, con il conteggio, per filtrare.
- **Archivio di ~200 siti tra i più usati**, dentro VARCO (nessuna rete): nome, dominio, nomi alternativi, categoria, pagine principali, ricerca sul sito. Niente loghi: l'icona vera compare quando il sito l'hai già visitato, altrimenti l'iniziale sul suo colore.
- **Ricerca tollerante:** «epic», «epc», «egs», «epic game store», «epci gmaes» trovano Epic Games; «yt» YouTube; «spotfy» Spotify.
- **Cerca direttamente su un sito:** «youtube lofi», «yt lofi» o «lofi su youtube» → «Cerca lofi su YouTube». Vale per i siti dell'archivio con una ricerca (Amazon, Reddit, GitHub, Wikipedia, Steam…). Le scorciatoie `!` della 0.28 funzionano come prima.
- **Priorità:** cronologia (visite e quanto di recente), preferiti, fast link, schede aperte e il workspace attivo.
- **Impara da solo:** un sito che non è nell'archivio, dopo **5 visite**, diventa un sito suggerito con il suo nome (es. «D2 Foundry»). Niente localhost né indirizzi di rete.
- **Ricorda le tue scelte:** se per «dis» scegli Discord qualche volta, la volta dopo è primo.
- **Ripiego:** se non riconosce nulla, la ricerca sul web. I suggerimenti del motore di ricerca arrivano sotto, solo se attivi in Impostazioni → Command center.

### Test da fare
- [ ] **T296** — Nella barra scrivi «epic»: in alto Epic Games con Negozio, Giochi gratis, Libreria. `Tab` passa sulle azioni, `Invio` apre quella scelta. **📸**
- [ ] **T297** — Scrivi «egs», «epc» ed «epic game store»: sempre Epic Games in alto.
- [ ] **T298** — Nella Home scrivi «youtube lofi»: in alto «Cerca lofi su YouTube», `Invio` apre la ricerca su YouTube.
- [ ] **T299** — Linguette: clic su «Ricerche» mostra solo le ricerche; «Tutto» le riporta tutte.
- [ ] **T300** — Un sito non famoso visitato 5 volte: scrivendo il suo nome compare tra i siti.
- [ ] **T301** — Scegli due volte lo stesso risultato per un testo corto (es. «dis» → Discord): la volta dopo è primo.
- [ ] **T302** — Tema chiaro e OLED: la tendina si legge bene.

**Stato:**
- 249 test superati (11 nuovi per il motore: ricerca tollerante, intenti, priorità, siti imparati, scelte, velocità).
- **Provato in VARCO** con un profilo di prova e tasti veri: «epic» nella barra (Epic Games in evidenza con le pagine principali, `Tab` sulle azioni, suggerimenti di Startpage sotto), «youtube lofi» nella Home (ricerca su YouTube con l'icona del sito), «gi» + `Invio` (la scelta viene ricordata).
- **Non provati:** tema chiaro e OLED, l'installer.

---

## Beta 0.40 — Launcher: più anelli, cartelle del PC, media, chiusura animata

Installer PC: `dist\VARCO Setup 0.40.0.exe` (con la firma VMP). Contiene anche tutta la 0.39 (il launcher), che non era stata pubblicata. Il telefono non cambia.

### Cosa cambia
- **Più anelli per profilo, come pagine.** Ogni profilo può avere fino a 5 anelli da 8 posti.
  - In modifica (`F2`): «Nuovo anello» (o il «+» sotto l'anello) e «Togli questo anello». I fast link di un anello tolto passano in «Altro nel profilo».
  - Per passare da un anello all'altro: `PagSu` / `PagGiù`, `Ctrl+← →`, la rotella del mouse sull'anello o i pallini sotto. L'anello gira di un ottavo nella direzione scelta.
  - `1`–`8` aprono i posti dell'anello che vedi. Aggiungendo un fast link, va nel primo posto libero di tutti gli anelli.
- **Cartelle e file del computer.**
  - In modifica, in cima al ventaglio: «Scegli una cartella del PC…» e «Scegli un file del PC…» (Esplora file). Vanno nel posto che stai modificando.
  - Cercando trovi anche Desktop, Documenti, Download, Immagini, Video, Musica, la cartella utente e i dischi (`Disco C:`, `Disco D:`…).
- **Media di siti e app.** In cima al ventaglio, «In riproduzione»:
  - i siti che suonano in VARCO (lettore della 0.37.1): clic sulla copertina per andare alla scheda;
  - le app di Windows che usano i controlli multimediali di sistema (Spotify, lettore multimediale, Chrome, VLC…);
  - indietro, play/pausa e avanti, anche con `F7`, `F8` e `F9` (sul primo, cioè quello che suona). Si aggiorna da solo ogni 2,5 secondi.
- **Chiusura animata:** il contrario dell'entrata. Gli spicchi rientrano in ordine inverso, il centro si rimpicciolisce, il ventaglio scivola via e il velo sparisce. Con «riduci movimento» di Windows solo una dissolvenza.

### Test da fare
- [ ] **T291** — `F2` → «Nuovo anello»: compare il secondo anello. Mettici qualcosa, poi passa da un anello all'altro con `PagGiù`, la rotella e i pallini. Chiudi e riapri: c'è ancora. **📸**
- [ ] **T292** — «Togli questo anello» sul secondo: i suoi fast link sono in «Altro nel profilo».
- [ ] **T293** — «Scegli una cartella del PC…»: scegli una cartella qualsiasi, finisce nel posto. Cerca «documenti» e «disco»: trovi le cartelle di Windows e i dischi.
- [ ] **T294** — Con YouTube che suona in VARCO e Spotify (app) aperto: tutti e due in «In riproduzione». Play/pausa e avanti funzionano dai pulsanti e da `F8` / `F9`. **📸**
- [ ] **T295** — Chiudi il launcher con `Esc`, con un clic fuori e aprendo un fast link: ogni volta esce con l'animazione al contrario.

**Stato:**
- 238 test superati (1 nuovo per gli anelli).
- **Provato in VARCO** con un profilo di prova: «Dal computer» in modifica, nuovo anello, «Documenti» messo nel primo posto del secondo anello e salvato (16 posti), `PagSu` per tornare al primo. Le schede che suonavano comparivano in «In riproduzione» e il pulsante play/pausa le comandava. La chiusura dura circa 0,3 s, poi la finestra si nasconde.
- La lettura dei media delle app di Windows funziona sul PC, ma al momento della prova nessuna app suonava: **comandi di Spotify e simili non provati**.
- **Non provati:** la finestra «Scegli una cartella…» (aperta a mano) e l'installer.
