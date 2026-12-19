-- ============================================================
-- DRUMS LUCK — schema Supabase (piano gratuito)
-- Incolla TUTTO questo file in: Supabase > SQL Editor > New query
-- poi premi RUN. Puoi rieseguirlo: è scritto per non rompersi
-- se lo lanci una seconda volta.
-- ============================================================

-- Tabella con lo stato di gioco di ogni giocatore.
-- "state" è un JSON con saldo, cassaforte, missioni, statistiche ecc.
create table if not exists public.player_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  username   text not null default 'Giocatore',
  state      jsonb not null default '{}'::jsonb,
  total_coins bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- Attiva la Row Level Security: senza policy nessuno legge niente.
alter table public.player_state enable row level security;

-- Permessi di tabella per gli utenti loggati: senza questi grant,
-- anche con le policy giuste, insert/select/update danno
-- "permission denied" (42501). Le policy sotto limitano poi
-- ogni giocatore alla propria riga. Rieseguire è sicuro.
grant select, insert, update on public.player_state to authenticated;

-- Ogni giocatore può LEGGERE solo la propria riga.
drop policy if exists "player_state_select_own" on public.player_state;
create policy "player_state_select_own"
  on public.player_state
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Ogni giocatore può CREARE solo la propria riga.
drop policy if exists "player_state_insert_own" on public.player_state;
create policy "player_state_insert_own"
  on public.player_state
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Ogni giocatore può AGGIORNARE solo la propria riga.
drop policy if exists "player_state_update_own" on public.player_state;
create policy "player_state_update_own"
  on public.player_state
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ------------------------------------------------------------
-- Classifica pubblica (solo username + totale coins).
-- La vista espone SOLO queste due colonne: lo stato di gioco
-- completo resta privato grazie alle policy qui sopra.
-- ------------------------------------------------------------
create or replace view public.leaderboard
with (security_invoker = false)
as
  select username, total_coins
  from public.player_state
  order by total_coins desc
  limit 50;

grant select on public.leaderboard to anon, authenticated;
