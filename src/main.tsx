import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './styles-slot-blackjack.css';
import './styles-roulette-bingo-sicbo.css';
import './styles-keno-plinko-coin.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Service worker: rende l'app installabile (icona in schermata Home).
// Strategia network-first: dopo un deploy si vede subito la versione nuova.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* opzionale */ });
  });
}
