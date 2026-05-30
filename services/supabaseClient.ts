import { createClient } from '@supabase/supabase-js';

// Use placeholders to prevent fatal crashes at module-load/startup time if env variables are missing
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder-url-to-prevent-crash.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_KEY || 'placeholder-key';

if (!process.env.EXPO_PUBLIC_SUPABASE_URL || !process.env.EXPO_PUBLIC_SUPABASE_KEY) {
  console.warn('Supabase URL or Key is missing from environment variables!');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

