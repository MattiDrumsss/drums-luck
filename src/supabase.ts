import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

/**
 * Controlli di configurazione (senza mai esporre i valori):
 * - URL deve essere https://<progetto>.supabase.co (niente percorsi tipo /rest/v1)
 * - la chiave deve essere la publishable (sb_publishable_…) o la vecchia anon JWT;
 *   la secret (sb_secret_…) NON deve mai stare nel sito: Supabase la blocca
 *   nel browser e la registrazione fallirebbe.
 */
function configProblem(url?: string, key?: string): string | null {
  if (!url || !key) return null; // non configurato: modalità ospite, nessun errore
  if (key.startsWith('sb_secret_'))
    return 'Nella variabile VITE_SUPABASE_ANON_KEY su Vercel c’è la chiave SECRET: va sostituita con la publishable key (sb_publishable_…) di Supabase → Project Settings → API Keys, poi Redeploy.';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'VITE_SUPABASE_URL su Vercel non è un indirizzo valido: deve essere il Project URL di Supabase, tipo https://abcdefgh.supabase.co, poi Redeploy.';
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.supabase.co'))
    return 'VITE_SUPABASE_URL su Vercel non sembra il Project URL di Supabase: deve essere tipo https://abcdefgh.supabase.co (copialo dal bottone Connect in Supabase), poi Redeploy.';
  if (parsed.pathname !== '/' && parsed.pathname !== '')
    return 'VITE_SUPABASE_URL su Vercel ha un percorso di troppo: deve finire con .supabase.co, senza /rest/v1 o altro, poi Redeploy.';
  return null;
}

export const supabaseConfigProblem: string | null = configProblem(rawUrl, rawKey);

/** true se le variabili Supabase sono impostate e plausibili. */
export const supabaseConfigured = Boolean(rawUrl && rawKey && !supabaseConfigProblem);

/** true se le variabili esistono ma sono sbagliate (diagnostica in login/Profilo). */
export const supabaseMisconfigured = Boolean(rawUrl && rawKey && supabaseConfigProblem);

/**
 * Client Supabase, oppure null se non configurato/mal configurato:
 * in quel caso l'app gira in modalità ospite con salvataggi locali.
 * La publishable key è pensata per stare nel sito: la sicurezza vera
 * la fanno le policy Row Level Security (vedi supabase/schema.sql).
 */
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(rawUrl as string, rawKey as string)
  : null;
