import { createClient } from '@supabase/supabase-js';

// Use standard Vite env variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing Supabase environment variables in Admin Panel.');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');
