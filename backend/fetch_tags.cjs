const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '../.env' });
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() { 
  const {data, error} = await supabase.from('papers').select('tag'); 
  if (error) console.error(error);
  else console.log(Array.from(new Set(data.map(d => d.tag)))); 
} 
run();
