import { applyCursorFilter, createAnonClient, encodeCursor, jsonResponse, normalizePaper, orderBySort } from '../_shared/catalog.js';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return jsonResponse({ ok: true });
  }

  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const url = new URL(req.url);
  const q = url.searchParams.get('q') || '';
  const limit = Math.min(Number(url.searchParams.get('limit') || 20), 50);
  const cursor = url.searchParams.get('cursor');
  const sort = url.searchParams.get('sort') || 'newest';

  if (!q.trim()) {
    return jsonResponse({ items: [], next_cursor: null });
  }

  const client = createAnonClient();
  let query = client.from('papers').select('*').textSearch('search_vector', q, { config: 'english', type: 'websearch' });
  const { field, descending } = orderBySort(sort);
  query = query.order(field, { ascending: !descending }).order('id', { ascending: !descending });
  query = applyCursorFilter(query, sort, cursor);
  query = query.limit(limit + 1);

  const { data, error } = await query;
  if (error) {
    return jsonResponse({ error: error.message }, 500);
  }

  const rows = (data || []).map(normalizePaper).filter(Boolean);
  const items = rows.slice(0, limit);
  const lastItem = items[items.length - 1];
  const nextCursor = rows.length > limit && lastItem
    ? encodeCursor(sort === 'most_cited' ? lastItem.citationCount : lastItem.createdAt, lastItem.id)
    : null;

  return jsonResponse({ items, next_cursor: nextCursor });
});
