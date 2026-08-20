import {
  applyCursorFilter,
  createAnonClient,
  encodeCursor,
  jsonResponse,
  normalizePaper,
  orderBySort,
} from '../_shared/catalog.js';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return jsonResponse({ ok: true });
  }

  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get('limit') || 20), 50);
  const cursor = url.searchParams.get('cursor');
  const tag = url.searchParams.get('tag');
  const authorId = url.searchParams.get('author_id');
  const q = url.searchParams.get('q');
  const sort = url.searchParams.get('sort') || 'newest';
  const ids = url.searchParams.get('ids');

  const client = createAnonClient();

  if (ids) {
    const idList = ids.split(',').map((item) => item.trim()).filter(Boolean);
    const { data, error } = await client.from('papers').select('*').in('id', idList);

    if (error) {
      return jsonResponse({ error: error.message }, 500);
    }

    const ordered = [...(data || [])].sort((left, right) => idList.indexOf(left.id) - idList.indexOf(right.id));
    return jsonResponse({ items: ordered.map(normalizePaper).filter(Boolean), next_cursor: null });
  }

  let query = client.from('papers').select('*');

  if (tag) query = query.ilike('tag', tag);
  if (authorId) query = query.eq('author_id', authorId);
  if (q) query = query.textSearch('search_vector', q, { config: 'english', type: 'websearch' });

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
