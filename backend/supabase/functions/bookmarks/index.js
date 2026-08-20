import { createAnonClient, getBearerToken, jsonResponse } from '../_shared/catalog.js';

async function requireUser(req) {
  const token = getBearerToken(req);
  if (!token) return null;

  const client = createAnonClient(token);
  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) return null;

  return { user: data.user, client };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return jsonResponse({ ok: true });
  }

  const auth = await requireUser(req);
  if (!auth) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  const { user, client } = auth;

  if (req.method === 'GET') {
    const { data, error } = await client
      .from('bookmarks')
      .select('paper_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) return jsonResponse({ error: error.message }, 500);
    return jsonResponse({ bookmarks: (data || []).map((row) => row.paper_id) });
  }

  if (req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const paperId = body.paper_id;
    if (!paperId) return jsonResponse({ error: 'Missing paper_id' }, 400);

    const { error } = await client.from('bookmarks').upsert({ user_id: user.id, paper_id: paperId });
    if (error) return jsonResponse({ error: error.message }, 500);

    const { data, error: fetchError } = await client.from('bookmarks').select('paper_id').eq('user_id', user.id).order('created_at', { ascending: false });
    if (fetchError) return jsonResponse({ error: fetchError.message }, 500);
    return jsonResponse({ bookmarks: (data || []).map((row) => row.paper_id) });
  }

  if (req.method === 'DELETE') {
    const url = new URL(req.url);
    const paperId = url.searchParams.get('paper_id');
    if (!paperId) return jsonResponse({ error: 'Missing paper_id' }, 400);

    const { error } = await client.from('bookmarks').delete().eq('user_id', user.id).eq('paper_id', paperId);
    if (error) return jsonResponse({ error: error.message }, 500);

    const { data, error: fetchError } = await client.from('bookmarks').select('paper_id').eq('user_id', user.id).order('created_at', { ascending: false });
    if (fetchError) return jsonResponse({ error: fetchError.message }, 500);
    return jsonResponse({ bookmarks: (data || []).map((row) => row.paper_id) });
  }

  if (req.method === 'PUT') {
    const body = await req.json().catch(() => ({}));
    const bookmarkIds = Array.isArray(body.bookmarks) ? body.bookmarks.filter(Boolean) : [];

    const { error: deleteError } = await client.from('bookmarks').delete().eq('user_id', user.id);
    if (deleteError) return jsonResponse({ error: deleteError.message }, 500);

    if (bookmarkIds.length > 0) {
      const rows = bookmarkIds.map((paperId) => ({ user_id: user.id, paper_id: paperId }));
      const { error: upsertError } = await client.from('bookmarks').upsert(rows, { onConflict: 'user_id,paper_id' });
      if (upsertError) return jsonResponse({ error: upsertError.message }, 500);
    }

    const { data, error: fetchError } = await client.from('bookmarks').select('paper_id').eq('user_id', user.id).order('created_at', { ascending: false });
    if (fetchError) return jsonResponse({ error: fetchError.message }, 500);
    return jsonResponse({ bookmarks: (data || []).map((row) => row.paper_id) });
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
});