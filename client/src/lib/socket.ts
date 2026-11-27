import { GameLink, LocalBackend, SupabaseBackend } from '@brainwashed/shared';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * The game connection of this tab. With Supabase configured, phones and the host talk through
 * Supabase Realtime; without it (local dev) only tabs of the same browser can play together.
 */
export const socket = new GameLink(url && key ? new SupabaseBackend(url, key) : new LocalBackend());

export const usingSupabase = socket.backendName === 'supabase';
