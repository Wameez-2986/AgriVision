import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder-url-to-prevent-crash.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_KEY || 'placeholder-key';

if (!process.env.EXPO_PUBLIC_SUPABASE_URL || !process.env.EXPO_PUBLIC_SUPABASE_KEY) {
  console.warn('Supabase URL or Key is missing from environment variables!');
}

/**
 * Default anonymous Supabase client instance.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Creates or returns a Supabase client with an active Clerk session JWT attached in the Authorization header.
 * This guarantees that PostgreSQL Row Level Security (RLS) policies evaluate `auth.jwt()` with the active user identity.
 */
export const getAuthenticatedSupabaseClient = (token?: string | null): SupabaseClient => {
  if (!token) {
    return supabase;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
};

