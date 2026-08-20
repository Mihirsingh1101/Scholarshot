import { createAnonClient, jsonResponse, normalizePaper } from '../_shared/catalog.js';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return jsonResponse({ ok: true });
  }

  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const url = new URL(req.url);
  const id = url.searchParams.get('id');

  if (!id) {
    return jsonResponse({ error: 'Missing id' }, 400);
  }

  const client = createAnonClient();
  const { data, error } = await client.from('papers').select('*').eq('id', id).maybeSingle();

  if (error) {
    return jsonResponse({ error: error.message }, 500);
  }

  return jsonResponse({ paper: normalizePaper(data) });
});
