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
  const name = url.searchParams.get('name');

  if (!id && !name) {
    return jsonResponse({ error: 'Missing id or name' }, 400);
  }

  const client = createAnonClient();
  let author = null;
  let authorIdToSearch = id;

  if (id && id !== 'undefined' && id !== 'null') {
    const { data } = await client.from('authors').select('*').eq('id', id).maybeSingle();
    author = data;
  } 
  
  // If we didn't find by ID but we have a name, search by name
  if (!author && name) {
    const { data, error } = await client.from('authors').select('*').ilike('name', `%${name}%`).limit(1).maybeSingle();
    if (error) {
      console.error('Error finding author by name:', error);
    }
    author = data;
    if (author) authorIdToSearch = author.id;
  }

  // Fetch publications
  let publicationsQuery = client.from('papers').select('*').order('created_at', { ascending: false }).limit(10);
  
  if (authorIdToSearch && authorIdToSearch !== 'undefined' && authorIdToSearch !== 'null') {
    publicationsQuery = publicationsQuery.eq('author_id', authorIdToSearch);
  } else if (name) {
    publicationsQuery = publicationsQuery.ilike('authors', `%${name}%`);
  } else {
    // Should not reach here if either id or name is present, but fallback to nothing
    publicationsQuery = publicationsQuery.eq('id', 'not-found');
  }

  const { data: publications, error: publicationsError } = await publicationsQuery;

  if (publicationsError) {
    return jsonResponse({ error: publicationsError.message }, 500);
  }

  const normalizedAuthor = normalizeAuthor(author) || {
    id: authorIdToSearch || 'synthetic',
    name: name || 'Author Unknown',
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

  // If the database didn't have explicit publications data in the author record, populate from recent papers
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
