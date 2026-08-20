const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '../../.env' });

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  const name = 'Jenni A. M. Sidey-Gibbons';
  
  // 1. Direct Edge Function fetch
  const response = await fetch(`${supabaseUrl}/functions/v1/authors?name=${encodeURIComponent(name)}`, {
    headers: { Authorization: `Bearer ${supabaseAnonKey}` }
  });
  const text = await response.text();
  console.log('Edge Function Response:', response.status, text);

  // 2. Direct DB Query
  const { data, error } = await supabase.from('authors').select('*').ilike('name', `%${name}%`);
  console.log('DB Query:', { data, error });
}

test();
