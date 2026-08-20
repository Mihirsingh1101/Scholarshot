import { createAnonClient, jsonResponse, normalizePaper } from '../_shared/catalog.js';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return jsonResponse({ ok: true });
  }

  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const url = new URL(req.url);
  const name = url.searchParams.get('name');

  if (!name) {
    return jsonResponse({ error: 'Missing journal name' }, 400);
  }

  const client = createAnonClient();
  
  // Try to find the journal in the database by exact or fuzzy name
  const { data: journal, error: journalError } = await client
    .from('journals')
    .select('*')
    .ilike('name', `%${name}%`)
    .limit(1)
    .maybeSingle();

  // If there's an actual database error, return it
  if (journalError && journalError.code !== 'PGRST116') {
    return jsonResponse({ error: journalError.message }, 500);
  }

  // Fetch recent publications for this journal from the papers table
  const { data: publications, error: publicationsError } = await client
    .from('papers')
    .select('*')
    .ilike('journal', `%${name}%`)
    .order('created_at', { ascending: false })
    .limit(10);

  if (publicationsError) {
    return jsonResponse({ error: publicationsError.message }, 500);
  }

  // Construct the journal object. If it doesn't exist in the DB, create a synthetic one
  // so the profile screen always renders gracefully.
  const normalizedJournal = journal ? {
    id: journal.id,
    name: journal.name,
    issn: journal.issn,
    publisher: journal.publisher,
    impactFactor: journal.impact_factor,
    subjectAreas: journal.subject_areas || [],
    publishingTimeline: journal.publishing_timeline || [],
    indexing: journal.indexing || [],
    aboutText: journal.about_text,
    coverImageUrl: journal.cover_image_url
  } : {
    id: 'synthetic',
    name: name,
    issn: null,
    publisher: null,
    impactFactor: null,
    subjectAreas: [],
    publishingTimeline: [],
    indexing: [],
    aboutText: null,
    coverImageUrl: null
  };

  normalizedJournal.recentPapers = (publications || []).map(normalizePaper);

  return jsonResponse({ journal: normalizedJournal });
});
