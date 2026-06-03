import { createAnonClient, jsonResponse, normalizeAuthor, normalizePaper } from '../_shared/catalog.js';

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
  const { data: author, error: authorError } = await client.from('authors').select('*').eq('id', id).maybeSingle();

  if (authorError) {
    return jsonResponse({ error: authorError.message }, 500);
  }

  const { data: publications, error: publicationsError } = await client
    .from('papers')
    .select('*')
    .eq('author_id', id)
    .order('created_at', { ascending: false })
    .limit(10);

  if (publicationsError) {
    return jsonResponse({ error: publicationsError.message }, 500);
  }

  const normalizedAuthor = normalizeAuthor(author) || {
    id,
    name: 'Author Unknown',
    title: null,
    institution: null,
    avatarUrl: null,
    verified: false,
    bio: null,
    stats: null,
    coAuthors: [],
    publications: [],
    citationsByYear: [],
  };

  if (!normalizedAuthor.publications || normalizedAuthor.publications.length === 0) {
    normalizedAuthor.publications = (publications || []).map((paper) => ({
      title: paper.title,
      journal: paper.journal,
      year: paper.year,
      citations: paper.citation_count ?? 0,
    }));
  }

  normalizedAuthor.recentPapers = (publications || []).map(normalizePaper);

  return jsonResponse({ author: normalizedAuthor });
});
