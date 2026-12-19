# GUIDA — Mettere DRUMS LUCK online gratis (GitHub + Vercel + Supabase)

Questa guida ti porta da zero al tuo link pubblico tipo
`drums-luck.vercel.app`, con account e salvataggi online.
**È tutto gratis**: non serve nessuna carta di credito, mai.
Se un sito te la chiede, hai cliccato il piano sbagliato: torna indietro.

L'ordine è questo, fai un passo alla volta:

1. **GitHub** — dove stanno i file del progetto
2. **Vercel** — pubblica il sito dal progetto GitHub (a questo punto il gioco già funziona)
3. **Supabase** — account e salvataggi online (opzionale ma consigliato)
4. **Icona sul telefono** — DRUMS LUCK come app nella schermata Home

Tempo totale: circa 20–30 minuti la prima volta. Fallo da computer se puoi,
è più comodo per caricare i file e copiare le chiavi.

> **Prima di iniziare**: scarica lo zip `drums-luck-vercel.zip` e **estrailo**
> (tasto destro → Estrai tutto / su Mac doppio clic). Dentro trovi la cartella
> `drums-luck` con tutti i file. È il **contenuto di quella cartella** che
> caricherai su GitHub, non lo zip.

---

## AGGIORNARE il sito già online — UN SOLO pacchetto (grafica identica a Muse + fix login)

Se hai già il sito online, usa **solo** lo zip
**`drums-luck-aggiornamento-completo.zip`**: contiene già **tutto insieme**
(grafica rifatta identica alla versione Muse **e** correzione login).
Non servono gli zip precedenti (`drums-luck-aggiornamento-grafica.zip`,
`drums-luck-fix-login.zip`): questo li sostituisce entrambi, fai **un solo
giro** su GitHub.

File dentro lo zip (già nelle loro cartelle, pronti da sostituire):
`index.html`, `package.json`, `package-lock.json`, `GUIDA.md`,
`src/App.tsx`, `src/art.tsx`, `src/common.tsx`, `src/main.tsx`,
`src/state.ts`, `src/supabase.ts`, `src/styles.css`,
`src/styles-slot-blackjack.css`, `src/styles-roulette-bingo-sicbo.css`,
`src/styles-keno-plinko-coin.css`, `src/games-slot-blackjack.tsx`,
`src/games-roulette-bingo-sicbo.tsx`, `src/games-keno-plinko-coin.tsx`,
`supabase/schema.sql`.

1. **Estrai lo zip** sul computer.
2. Apri il tuo repository su **GitHub** → **Add file** → **Upload files**.
3. **Trascina tutti i file estratti** (con le loro cartelle `src` e
   `supabase`) nella pagina di caricamento: GitHub li mette nelle **stesse
   cartelle** del repo e per quelli che esistono già conferma la
   **sostituzione**. I file nuovi (i tre `src/styles-*.css` dei giochi)
   vengono aggiunti.
   - Se trascinando le cartelle non funziona: apri la cartella `src` del
     repo su GitHub e trascina lì dentro i file `src/...`, poi fai lo
     stesso con `index.html`, `package.json`, `package-lock.json` e
     `GUIDA.md` nella cartella principale, e `schema.sql` nella cartella
     `supabase`.
4. In fondo alla pagina clicca **Commit changes**.
5. **Vercel ripubblica da solo** in circa un minuto. Poi ricarica il sito
   sul telefono (se vedi ancora la vecchia grafica, chiudi e riapri la
   scheda, o ricarica due volte).

La nuova versione apre con la **pagina iniziale di benvenuto/login**:
ACCEDI, REGISTRATI o GIOCA COME OSPITE subito all'apertura, poi
**ENTRA NEL CASINÒ**. Saldo e progressi ospite salvati sul telefono
restano; se eri già registrato, accedi con la stessa email.

### Consigliato: riesegui `supabase/schema.sql` (sicuro, non cancella nulla)

Lo script è fatto per essere rieseguito: crea/aggiorna tabella, permessi e
classifica senza toccare account e salvataggi esistenti.

1. Vai su **supabase.com** → il tuo progetto → **SQL Editor** → **New query**.
2. Apri il file `supabase/schema.sql` dello zip, copia **tutto** il
   contenuto e incollalo nella query.
3. Clicca **Run**. Deve dire successo (se vedi avvisi tipo "already
   exists" va bene lo stesso).

### Checklist login (se registrazione/accesso danno errore)

Ora gli errori sono **veri e scritti in italiano**, con un piccolo
"dettaglio tecnico" sotto: leggilo, dice esattamente cosa manca.
In alto nella card login c'è anche la riga **Online:** — deve dire
**collegato**. Controlla in ordine:

1. **Online: non configurato** → su **Vercel** → progetto → **Settings** →
   **Environment Variables** devono esserci entrambe, su **Production**,
   tipo **Config** (non Sensitive):
   - `VITE_SUPABASE_URL` = il Project URL di Supabase
     (Supabase → **Settings** → **API** → Project URL). Se per sbaglio
     finisce con `/rest/v1` o un altro percorso, il sito lo rimuove da
     solo e usa l'indirizzo base: gli account funzionano lo stesso.
   - `VITE_SUPABASE_ANON_KEY` = la chiave **publishable**
     (`sb_publishable_...`, Supabase → **Settings** → **API Keys**).
     **Mai** la chiave secret/service_role nel sito o su GitHub.
   Dopo averle toccate: Vercel → **Deployments** → **⋯** sull'ultimo →
   **Redeploy**.
2. **Online: configurazione da correggere** → una delle due variabili è
   sbagliata (es. chiave secret al posto della publishable, o URL non di
   Supabase): correggila come sopra e fai **Redeploy**.
3. **Errore che parla di tabella/permessi** → riesegui `supabase/schema.sql`
   come spiegato sopra.
4. **"Conferma la tua email"** → su Supabase → **Authentication** →
   **Sign In / Providers** → **Email**: spegni **Confirm email**, poi
   riprova ad accedere.
5. **Password dimenticata / account già esistente** → usa la scheda
   **ACCEDI** con la stessa email e password della registrazione.

Se l'account si crea ma il salvataggio online fallisce, entri comunque e
giochi con il salvataggio sul telefono: in **Profilo** trovi lo stato
Online e il pulsante **RIPROVA SALVATAGGIO ONLINE**.

---

## PARTE 1 — GitHub (i file del progetto)

### 1.1 Crea l'account GitHub (gratis)

1. Vai su **github.com**
2. Clicca **Sign up** in alto a destra
3. Inserisci email, password e nome utente, poi segui le istruzioni
   (ti arriverà un codice di conferma via email)
4. Quando chiede il piano, resta sul **Free**: non serve altro

### 1.2 Crea il repository

Un "repository" (repo) è la cartella online del progetto.

1. In alto a destra clicca il **+** → **New repository**
2. **Repository name**: scrivi `drums-luck`
3. **Public o Private?**
   - **Public**: chiunque può vedere il codice (il gioco resta tuo, gli altri
     possono solo leggere i file). Va benissimo ed è la scelta normale.
   - **Private**: il codice lo vedi solo tu. Vercel funziona uguale.
   - Scegli tu: per il funzionamento non cambia niente.
4. **NON** spuntare "Add a README file" (il progetto ne ha già uno)
5. Clicca **Create repository**

### 1.3 Carica i file

1. Nella pagina del repo appena creato, clicca **uploading an existing file**
   (oppure **Add file → Upload files**)
2. Apri la cartella `drums-luck` estratta dallo zip
3. Seleziona **tutto il contenuto** della cartella (file e sottocartelle:
   `src`, `public`, `supabase`, `package.json`, ecc.) e **trascinalo**
   nella finestra di GitHub
   - ⚠️ Carica i file **dentro** la cartella, non la cartella stessa e
     **non lo zip**: su GitHub, nella prima schermata del repo, devi vedere
     `package.json`, `index.html`, `src`… Se vedi una cartella `drums-luck`
     dentro il repo, hai caricato un livello di troppo (vedi Problemi comuni).
   - Le cartelle `node_modules` e `dist` **non** ci sono e non servono:
     Vercel le ricrea da solo.
4. Aspetta che finisca il caricamento, poi in basso clicca **Commit changes**

> **Limite dell'upload da web**: GitHub accetta al massimo 100 file alla volta
> e 25 MB per file. Questo progetto è molto sotto entrambi i limiti, quindi
> l'upload da web basta. Se in futuro vorrai modificare i file spesso,
> scarica gratis **GitHub Desktop** (desktop.github.com): colleghi la
> cartella e pubblichi le modifiche con due clic (Commit → Push).

---

## PARTE 2 — Vercel (il sito online)

### 2.1 Crea l'account Vercel (gratis)

1. Vai su **vercel.com**
2. Clicca **Sign Up** → **Continue with GitHub**
3. Autorizza il collegamento con il tuo account GitHub
4. Piano **Hobby** (gratis, per uso personale): non chiede carta

### 2.2 Pubblica il progetto

1. Nella dashboard Vercel clicca **Add New… → Project**
2. Nella lista dei repository GitHub, trova **drums-luck** e clicca **Import**
   - Se non lo vedi: clicca "Adjust GitHub App Permissions" e dai a Vercel
     il permesso di vedere quel repository
3. Vercel riconosce da solo che è un progetto **Vite**: lascia tutto com'è
   (Framework Preset: Vite, Build Command e Output Directory automatici)
4. Clicca **Deploy** e aspetta circa un minuto
5. Quando finisce, clicca **Continue to Dashboard** oppure direttamente
   l'anteprima: il tuo sito è online a un indirizzo tipo
   **`https://drums-luck.vercel.app`** (il nome esatto te lo mostra Vercel)

🎉 **A questo punto il gioco già funziona**: aprilo dal telefono e arrivi
subito alla **pagina iniziale di accesso**: tocca **GIOCA COME OSPITE** e
sei dentro (progressi salvati sul dispositivo che stai usando). La parte 3
serve per attivare **ACCEDI / REGISTRATI** sulla stessa pagina iniziale,
con salvataggi online su tutti i dispositivi.

> Ogni volta che aggiornerai i file su GitHub, Vercel ripubblica il sito da
> solo in automatico. Non devi rifare niente.

---

## PARTE 3 — Supabase (account e salvataggi online, gratis)

Supabase è il servizio che tiene account e database. Piano **Free**,
nessuna carta.

### 3.1 Crea account e progetto

1. Vai su **supabase.com** → **Start your project** → accedi con GitHub
   (consigliato, un account in meno) oppure con email
2. Clicca **New project**
3. Compila così:
   - **Name**: `drums-luck`
   - **Database Password**: inventane una forte e **conservala** (salvala
     nelle note o nel gestore password: serve solo a te, non va messa
     nel sito e non va data a nessuno)
   - **Region**: scegli una in Europa, es. **West EU (Ireland)** o
     **Central EU (Frankfurt)** — più vicina = più veloce
   - **Pricing Plan**: **Free**
4. Clicca **Create new project** e aspetta 1–2 minuti che finisca di prepararlo

### 3.2 Crea la tabella (copia-incolla)

1. Nel menu a sinistra di Supabase clicca **SQL Editor**
2. Clicca **New query**
3. Apri il file **`supabase/schema.sql`** del progetto (con Blocco note /
   TextEdit), seleziona **tutto** il contenuto e copialo
4. Incollalo nella finestra della query e clicca **Run** (in basso a destra)
5. Deve rispondere con un messaggio di successo ("Success. No rows returned"
   va benissimo)

Questo crea la tabella dei salvataggi e le **regole di sicurezza**:
ogni giocatore può leggere e scrivere **solo i propri dati**. La classifica
pubblica mostra solo nome giocatore e totale coins, nient'altro.

### 3.3 Impostazioni account

1. Menu a sinistra → **Authentication** → **Sign In / Providers**
   (nelle versioni nuove si chiama così; prima era "Providers")
2. **Email** deve essere attivo (di default lo è): è il login con
   email + password
3. **Consiglio per semplicità**: apri le impostazioni Email e **disattiva
   "Confirm email"**. Così chi si registra entra subito, senza dover
   cliccare il link di conferma nella casella email. Per un gioco tra amici
   è la via più semplice.
   - Se invece la lasci attiva: chi si registra deve aprire l'email di
     conferma e cliccare il link prima di poter accedere. Funziona uguale,
     è solo un passaggio in più (e le email gratis di Supabase hanno un
     limite di invio basso, circa poche all'ora: con "Confirm email" spento
     eviti il problema).
4. Menu **Authentication → URL Configuration**:
   - **Site URL**: incolla il tuo link Vercel, es. `https://drums-luck.vercel.app`
   - **Redirect URLs**: aggiungi lo stesso link (bottone **Add URL**)
   - Salva con **Save**

### 3.4 Copia le due chiavi

1. Menu a sinistra in basso → **Project Settings** (icona ingranaggio) → **API Keys**
   (oppure bottone **Connect** in alto nel progetto: mostra URL e chiave pronti)
2. Ti servono due valori:
   - **Project URL** (tipo `https://abcdefgh.supabase.co`)
   - **Publishable key** (inizia con `sb_publishable_…`), nella scheda
     **Publishable and secret API keys**
3. ⚠️ Nei progetti nuovi Supabase **non c'è più la vecchia chiave "anon"**:
   la **publishable key è la sua sostituta** e va messa esattamente dove
   questa guida dice "anon". È fatta per stare nel sito: è pubblica e
   sicura, perché la protezione vera la fanno le regole del punto 3.2.
   La chiave **secret** (`sb_secret_…`, vecchia `service_role`) invece
   **NON va mai** messa nel sito, su GitHub o mandata a qualcuno: quella
   apre tutto. A te non serve, ignorala.

### 3.5 Collega le chiavi a Vercel

1. Vai su **vercel.com** → apri il progetto **drums-luck**
2. **Settings** (in alto) → **Environment Variables** (a sinistra)
3. Aggiungi la prima variabile:
   - **Key**: `VITE_SUPABASE_URL`
   - **Value**: il Project URL copiato prima (se finisce con `/rest/v1`,
     il sito lo corregge da solo: non serve rifare la variabile)
   - **Environment**: lascia spuntato **Production** (se è spuntato solo
     Preview/Development, il sito vero non la vede!)
   - Clicca **Save**
4. Aggiungi la seconda:
   - **Key**: `VITE_SUPABASE_ANON_KEY`
   - **Value**: la publishable key (`sb_publishable_…`) — **mai** la secret
   - **Environment**: **Production** spuntato
   - Clicca **Save**

   ⚠️ Se Vercel si lamenta del prefisso `VITE_` ("remove the public
   framework prefix…"), è perché la variabile è impostata come **Secret**:
   cambia il tipo/visibilità in **Config** (o togli la spunta "Sensitive").
   Il nome deve restare con `VITE_` davanti, e va bene così: URL e
   publishable key sono pubblici per natura.
5. Ora ripubblica il sito con le nuove impostazioni:
   **Deployments** (in alto) → sul deploy più recente clicca i **tre puntini**
   → **Redeploy** → conferma **Redeploy**
6. Aspetta che finisca (circa un minuto)

### 3.6 Verifica finale

1. Apri il tuo link Vercel dal telefono: arrivi alla **pagina iniziale di
   accesso** (ACCEDI / REGISTRATI / GIOCA COME OSPITE)
2. Tocca **REGISTRATI**, metti username, email e password e conferma
3. Gioca una partita, poi **ricarica la pagina**: entri diretto, saldo e
   progressi restano
4. Prova da un altro dispositivo (o dal computer): stesso link, pagina
   iniziale → **ACCEDI** con la stessa email: ritrovi saldo e progressi

Se sulla pagina iniziale vedi solo "GIOCA COME OSPITE" senza i campi email/password,
le variabili del punto 3.5 non sono state lette: ricontrolla i nomi
(devono essere **esattamente** `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`)
e rifai il Redeploy.

---

## PARTE 4 — Icona sulla schermata Home (come una vera app)

Il logo di DRUMS LUCK è già impostato come icona dell'app: quando aggiungi
il sito alla schermata Home, l'icona sarà automaticamente quel logo e il
gioco si aprirà a tutto schermo, senza barra del browser.

### iPhone (Safari)

1. Apri il tuo link Vercel in **Safari** (deve essere Safari, non Chrome)
2. Tocca il pulsante **Condividi** (quadrato con la freccia in su)
3. Scorri e tocca **Aggiungi alla schermata Home**
4. Lascia il nome **DRUMS LUCK** e tocca **Aggiungi**
5. L'icona con il logo compare in Home: toccala e il casinò si apre
   a tutto schermo come un'app 🎰

### Android (Chrome)

1. Apri il tuo link Vercel in **Chrome**
2. Tocca i **tre puntini** in alto a destra
3. Tocca **Installa app** (oppure **Aggiungi a schermata Home**)
4. Conferma con **Installa / Aggiungi**
5. L'icona con il logo compare in Home e si apre a tutto schermo

Puoi mandare il link agli amici: ognuno può installarsela così e crearsi
il proprio account gratis.

---

## Limiti dei piani gratuiti (da sapere)

- **Vercel Hobby**: gratis per uso personale, traffico più che sufficiente
  per te e i tuoi amici. Se un giorno diventasse un progetto commerciale,
  servirebbe il piano a pagamento: per giocare tra amici non succede.
- **Supabase Free**: spazio e utenti più che abbondanti per un gioco così.
  Unica cosa da sapere: **se nessuno usa il progetto per circa una settimana,
  Supabase lo mette in pausa** per risparmiare risorse. Non perdi niente:
  vai su supabase.com, apri il progetto e clicca **Restore project**;
  dopo un paio di minuti account e salvataggi tornano attivi. Finché tu o
  i tuoi amici giocate ogni tanto, non va in pausa.
- **Nessun costo** finché resti nei piani Free. Non inserire mai la carta:
  non serve per nessuna di queste cose.

---

## Problemi di login/registrazione — checklist in ordine

Se toccando **CREA ACCOUNT E GIOCA** o **ACCEDI E GIOCA** esce un errore,
la pagina ora scrive la **causa precisa** e sotto un **dettaglio tecnico**:
fai uno screenshot di quel messaggio, è la cosa più utile per capire.
Intanto controlla in quest'ordine (le cause più frequenti sono le prime):

1. **"Confirm email" ancora attivo** (causa n.1): Supabase → menu sinistro
   **Authentication** → **Sign In / Providers** → **Email** → disattiva
   **Confirm email** → **Save**. Poi registrati di nuovo. Se invece vuoi
   tenerlo attivo, apri il link di conferma arrivato via email (anche Spam)
   e poi usa **ACCEDI**.
2. **Variabili Vercel non in Production o Redeploy mancante**: Vercel →
   progetto → **Settings → Environment Variables**: `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` devono esistere con **Production** spuntato e
   tipo **Config** (non Secret). Dopo ogni modifica: **Deployments** →
   tre puntini sul deploy più recente → **Redeploy** → conferma, aspetta
   circa un minuto e ricarica il sito.
3. **Chiave sbagliata**: il valore di `VITE_SUPABASE_ANON_KEY` deve iniziare
   con `sb_publishable_…` (Supabase → **Project Settings → API Keys** →
   scheda **Publishable and secret API keys**, oppure bottone **Connect**).
   Se inizia con `sb_secret_…` è la chiave secret: sostituiscila subito,
   nel browser viene bloccata. URL e chiave devono essere **dello stesso
   progetto** Supabase.
4. **URL sbagliato**: `VITE_SUPABASE_URL` deve essere il Project URL del
   tuo progetto, tipo `https://abcdefgh.supabase.co`. Se dopo c'è
   `/rest/v1` o un altro percorso, il sito lo rimuove automaticamente e
   gli account funzionano: è un errore solo se l'indirizzo non è di
   Supabase o è di un altro progetto.
5. **Site URL / Redirect URL**: Supabase → **Authentication → URL
   Configuration**: **Site URL** = il tuo link Vercel
   (es. `https://drums-luck.vercel.app`) e lo stesso link in
   **Redirect URLs** (bottone **Add URL**) → **Save**.
6. **Tabella salvataggi**: Supabase → **SQL Editor → New query** → incolla
   tutto `supabase/schema.sql` → **Run**. Rieseguirlo è sicuro: non cancella
   account né progressi. Serve se in **Profilo** leggi "Salvataggio online
   non attivo": lì trovi scritto cosa manca e il pulsante
   **RIPROVA SALVATAGGIO ONLINE**.
7. **Account già registrato**: usa **ACCEDI** con la stessa email/password
   (la pagina ti sposta da sola sul tab giusto).
8. **Progetto in pausa**: se Supabase mostra **Restore project**, cliccalo,
   aspetta qualche minuto e riprova.

Nella pagina di login, in alto nella card, leggi lo stato:
**Online: collegato** (variabili presenti), **non configurato** (mancano le
variabili su Vercel) o **configurazione da correggere** (con la spiegazione
sotto). Anche se il salvataggio online non è attivo, con l'account entri
comunque nel gioco e i progressi restano sul dispositivo finché non si
sistema.

---

## Problemi comuni

**Pagina bianca o errore 404 su Vercel**
Quasi sempre i file sono stati caricati un livello di troppo: su GitHub,
nella prima pagina del repo, devi vedere subito `package.json` e `index.html`.
Se invece vedi una cartella `drums-luck` che li contiene, cancella tutto e
ricarica **il contenuto** della cartella (punto 1.3). Vercel ripubblica da solo.

**Il gioco funziona ma non c'è il login (solo ospite)**
Mancano le variabili su Vercel oppure non hai fatto il Redeploy dopo averle
aggiunte. Rifai i punti 3.5 e 3.6.

**Registrazione ok ma l'accesso dice "Email not confirmed"**
Hai lasciato attiva la conferma email. O clicchi il link arrivato via email,
oppure disattiva "Confirm email" come al punto 3.3 e registrati di nuovo.

**Il login gira a vuoto o rimanda a una pagina strana**
Controlla **Authentication → URL Configuration** su Supabase: Site URL e
Redirect URLs devono contenere il tuo link Vercel esatto, con `https://`
davanti (punto 3.3).

**Il saldo non si salva online / su un altro dispositivo è diverso**
Controlla di essere **acceduto con lo stesso account** su entrambi
(Profilo → deve esserci la tua email, non "Modalità ospite").
In modalità ospite i progressi stanno solo su quel dispositivo/browser:
se cancelli i dati del browser, si perdono. Con l'account sono al sicuro
nel cloud.

**Supabase dice che il progetto è in pausa**
È il limite del piano free dopo circa una settimana di inattività:
apri supabase.com → progetto drums-luck → **Restore project**, aspetta
qualche minuto e ricarica il sito. Dati e account restano.

**Ho aggiornato i file su GitHub ma il sito è quello vecchio**
Vercel ripubblica in automatico a ogni modifica su GitHub: controlla in
**Deployments** che l'ultimo deploy sia finito (Ready). Se hai l'app in
schermata Home, chiudila e riaprila: carica sempre l'ultima versione.

---

## Riassunto lampo

1. GitHub: nuovo repo `drums-luck` → carica il **contenuto** della cartella
2. Vercel: **Add New → Project → Import** → Deploy → hai il link, il gioco già va
3. Supabase: nuovo progetto Free → **SQL Editor** → incolla `supabase/schema.sql` → Run
4. Supabase Authentication: spegni "Confirm email", imposta Site URL = link Vercel
5. Vercel Settings → Environment Variables: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` → **Redeploy**
6. Telefono: Safari/Chrome → **Aggiungi a schermata Home** → icona logo, tutto schermo

Buon divertimento, e che la moneta cada sempre dalla parte giusta. 🪙

---

## Aggiornamento cassaforte, suoni e fiches (19 dicembre 2026)

- **Cassaforte**: impaginazione centrata (porta aperta tutta dentro la
  card) e animazione completa: maniglione che gira, spie verdi in
  sequenza, chiavistelli, sfiato, porta che si spalanca con luce
  dorata; al riclic animazione inversa e blocco. Si apre solo
  toccando la porta.
- **Suoni**: nuovo motore audio sintetizzato (niente file): leva e
  rulli slot realistici, fiches in ceramica, carte, pallina roulette,
  dadi sotto campana, pioli Plinko, moneta Testa o Croce, caveau
  metallico, fanfare a livelli. Rispetta i toggle suoni/vibrazione.
- **Blackjack**: le fiches si **aggiungono** alla puntata (es.
  50+10+25=85) e volano sulla pila a lato del tavolo; tocca la pila
  per togliere l'ultima. Vale anche in 1v1.
- Per aggiornare il sito già online: sostituisci i file del pacchetto
  `drums-luck-aggiornamento-cassaforte-suoni-fiches.zip` nel repo
  GitHub (stesse cartelle) e conferma il commit: Vercel ripubblica da
  solo. Saldo, account e progressi restano.

## Fix Ruota bonus (19 dicembre 2026)

- Ruota ridisegnata: numeri premi radiali e sempre leggibili (mai
  capovolti), moneta centrale col 7 ferma e dritta, pioli regolari
  sul bordo e arresto con il centro dello spicchio vincente
  esattamente sotto la freccia, con spicchio evidenziato.
- Per aggiornare: sostituisci i file di `drums-luck-fix-ruota-bonus.zip`
  nel repo GitHub (stesse cartelle) e conferma il commit.
