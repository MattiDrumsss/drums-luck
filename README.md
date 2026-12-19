# DRUMS LUCK 🎰

Casinò web con **coins virtuali e finti** (nessun soldo vero): Slot, Blackjack
(contro il bot e 1v1 sullo stesso telefono), Roulette europea, Bingo, Sic Bo,
Keno, Plinko e Testa o Croce. Stesso saldo, cassaforte, ricariche gratuite,
ruota bonus giornaliera, missioni, livelli VIP, statistiche e classifica.

## Come funziona

- **Modalità ospite** (subito, senza configurare niente): i progressi si
  salvano nel browser del dispositivo (`localStorage`).
- **Account online** (opzionale, gratis con Supabase): email + password,
  progressi salvati nel cloud e ritrovati su ogni dispositivo, più la
  classifica pubblica (solo nome giocatore + totale coins).

## Stack (tutto gratis)

- [Vite](https://vitejs.dev) + React + TypeScript — sito statico
- [Vercel](https://vercel.com) piano Hobby — hosting gratuito
- [Supabase](https://supabase.com) piano Free — account e database Postgres
  con Row Level Security (ognuno legge/scrive solo i propri dati)

## Avvio in locale

```bash
npm install
npm run dev
```

Per provare anche l'account online in locale, copia `.env.example` in `.env`
e incolla URL e chiave anon del tuo progetto Supabase.

## Pubblicazione

Segui **[GUIDA.md](./GUIDA.md)**: spiega passo passo, in modo elementare,
come mettere il progetto su GitHub, pubblicarlo su Vercel, collegare
Supabase gratis e aggiungere l'icona alla schermata Home del telefono.

## Struttura

```
src/            codice dell'app (giochi, schermate, salvataggi)
public/icons/   icone dell'app (logo) per schermata Home e favicon
public/manifest.webmanifest   configurazione PWA
supabase/schema.sql           tabella + regole di sicurezza da incollare in Supabase
GUIDA.md        guida completa di pubblicazione
```
