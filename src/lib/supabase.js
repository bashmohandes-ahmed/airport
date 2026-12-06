import { createClient } from '@supabase/supabase-js';

// The Supabase publishable key is designed for browser use.
// Never replace it with an sb_secret_... key or a service-role key.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://gnxcwwsfzscrgegpjcxw.supabase.co';

const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_LQ3y6UZwHxwnQXQpqvPl4w_o193VBvw';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
