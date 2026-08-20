import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY');
}

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function getBearerToken(req) {
  const header = req.headers.get('authorization') || '';
  if (!header.toLowerCase().startsWith('bearer ')) return null;
  return header.slice(7);
}

export function createAnonClient(accessToken = null) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
    global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
  });
}

export function createServiceClient() {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY');
  }

  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

export function normalizePaper(row) {
  if (!row) return null;

  return {
    id: row.id,
    createdAt: row.created_at,
    title: row.title,
    authors: row.authors,
    authorId: row.author_id,
    year: row.year,
    journal: row.journal,
    abstract: row.abstract,
    fullAbstract: row.full_abstract,
    tag: row.tag,
    imageUrl: row.image_url,
    pdfUrl: row.pdf_url,
    doi: row.doi,
    storyHeadline: row.story_headline,
    storyContent: row.story_content,
    storyTags: row.story_tags || [],
    researchSections: row.research_sections || [],
    citationCount: row.citation_count ?? 0,
  };
}

export function normalizeAuthor(row) {
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    title: row.title,
    institution: row.institution,
    avatarUrl: row.avatar_url,
    verified: Boolean(row.verified),
    bio: row.bio,
    stats: row.stats || null,
    coAuthors: row.co_authors || [],
    publications: row.publications || [],
    citationsByYear: row.citations_by_year || [],
  };
}

export function encodeCursor(sortValue, id) {
  return encodeURIComponent(JSON.stringify({ sortValue, id }));
}

export function decodeCursor(cursor) {
  if (!cursor) return null;
  try {
    return JSON.parse(decodeURIComponent(cursor));
  } catch {
    return null;
  }
}

export function orderBySort(sort = 'newest') {
  if (sort === 'most_cited') {
    return { field: 'citation_count', descending: true };
  }

  return { field: 'created_at', descending: true };
}

export function applyCursorFilter(query, sort, cursor) {
  const decoded = decodeCursor(cursor);
  if (!decoded) return query;

  const sortValue = decoded.sortValue;
  const id = decoded.id;

  if (sort === 'most_cited') {
    return query.or(`citation_count.lt.${sortValue},and(citation_count.eq.${sortValue},id.lt.${id})`);
  }

  return query.or(`created_at.lt.${sortValue},and(created_at.eq.${sortValue},id.lt.${id})`);
}
