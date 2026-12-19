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

## AGGIORNARE il sito già online (nuova grafica / nuovi file)

Se hai già il sito online e ricevi lo zip
**`drums-luck-aggiornamento-grafica.zip`** con **solo i file da sostituire**:

1. **Estrai lo zip** sul computer. Dentro trovi i file già nelle loro
   cartelle (es. `src/App.tsx`, `src/styles.css`, `src/art.tsx` nuovo).
2. Apri il tuo repository su **GitHub** → **Add file** → **Upload files**.
3. **Trascina i file estratti** (con le loro cartelle) nella pagina di
   caricamento: GitHub li mette nelle **stesse cartelle** del repo e, per
   quelli che esistono già, ti chiede conferma: conferma la
   **sostituzione** (i file vecchi vengono rimpiazzati, gli altri restano).
   - Se trascinando le cartelle non funziona: apri la cartella `src` del
     repo su GitHub e trascina lì dentro i file `src/...` uno a uno,
     confermando ogni sostituzione.
4. In fondo alla pagina clicca **Commit changes**.
5. **Vercel ripubblica da solo** in circa un minuto: non devi toccare
   niente. Poi ricarica il sito sul telefono (se vedi ancora la vecchia
   grafica, chiudi e riapri la scheda, o ricarica due volte).

La nuova versione ha la **pagina iniziale di login**: ACCEDI, REGISTRATI o
GIOCA COME OSPITE subito all'apertura. Saldo e progressi ospite salvati sul
telefono restano; se eri già registrato, accedi con la stessa email.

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
   - **Value**: il Project URL copiato prima
   - Clicca **Save**
4. Aggiungi la seconda:
   - **Key**: `VITE_SUPABASE_ANON_KEY`
   - **Value**: la publishable key (`sb_publishable_…`)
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
