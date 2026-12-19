import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** true se le variabili Supabase sono state impostate (su Vercel o in .env). */
export const supabaseConfigured = Boolean(url && anonKey);

/**
 * Client Supabase, oppure null se non configurato:
 * in quel caso l'app gira in modalità ospite con salvataggi locali.
 * La chiave "anon public" è pensata per stare nel sito: la sicurezza
 * vera la fanno le policy Row Level Security (vedi supabase/schema.sql).
 */
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url as string, anonKey as string)
  : null;
