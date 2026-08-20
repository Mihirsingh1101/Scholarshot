import { functionsBaseUrl, supabase, supabaseAnonKey } from './supabase';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function assertConfigured() {
  if (!functionsBaseUrl) {
    throw new Error('Supabase URL is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
  }
}

function buildUrl(path, query = {}) {
  assertConfigured();
  const url = new URL(`${functionsBaseUrl}/${path.replace(/^\//, '')}`);
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, String(value));
  });
  return url;
}

async function fetchJson(path, { method = 'GET', query, body, token } = {}) {
  const url = buildUrl(path, query);
  
  let finalToken = token;
  if (!finalToken) {
    const { data } = await supabase.auth.getSession();
    finalToken = data?.session?.access_token;
  }

  const headers = {
    apikey: supabaseAnonKey || '',
    Authorization: finalToken ? `Bearer ${finalToken}` : `Bearer ${supabaseAnonKey}`,
    'Content-Type': 'application/json',
  };

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const raw = await response.text();
  let payload = null;

  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = raw;
  }

  if (!response.ok) {
    const message = payload?.error || payload?.message || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

function normalizePaper(row) {
  if (!row) return null;

  return {
    id: row.id,
    createdAt: row.created_at,
    title: row.title,
    authors: row.authors,
    authorId: row.author_id,
    authorsList: row.authors_list || [],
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

function normalizeAuthor(row) {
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

function encodeCursor(sortValue, id) {
  return btoa(JSON.stringify({ sortValue, id }));
}

function decodeCursor(cursor) {
  if (!cursor) return null;
  try {
    return JSON.parse(atob(cursor));
  } catch {
    return null;
  }
}

function withListMetadata(items, nextCursor) {
  const output = items;
  output.nextCursor = nextCursor || null;
  return output;
}

function sortFieldAndOrder(sort) {
  if (sort === 'most_cited') {
    return { sortField: 'citation_count', descending: true };
  }

  return { sortField: 'created_at', descending: true };
}

function orderRowIds(rows, ids) {
  const orderMap = new Map(ids.map((id, index) => [id, index]));
  return [...rows].sort((left, right) => (orderMap.get(left.id) ?? 9999) - (orderMap.get(right.id) ?? 9999));
}

async function loadBookmarkToken() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

export async function getFeedPapers(options = {}) {
  const {
    limit = DEFAULT_LIMIT,
    cursor,
    tag,
    authorId,
    query,
    sort = 'newest',
    ids,
  } = options;

  const requestLimit = Math.min(Number(limit) || DEFAULT_LIMIT, MAX_LIMIT);
  const response = await fetchJson('papers', {
    query: {
      limit: requestLimit,
      cursor,
      tag,
      author_id: authorId,
      q: query,
      sort,
      ids: Array.isArray(ids) ? ids.join(',') : ids,
    },
  });

  const items = (response?.items || []).map(normalizePaper).filter(Boolean);
  return withListMetadata(items, response?.next_cursor || null);
}

export async function getRecommendedPapers() {
  // 1. Check if user is logged in
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return getFeedPapers(); // Fallback to generic feed

  // 2. Fetch User Profile
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('interested_tags, custom_keywords')
    .eq('id', session.user.id)
    .single();

  if (!profile || (!profile.interested_tags?.length && !profile.custom_keywords?.length)) {
    return getFeedPapers(); // Fallback to generic feed if no profile
  }

  // 3. Build Recommendation Query directly using supabase JS
  let query = supabase.from('papers').select('*');

  if (profile.interested_tags?.length > 0) {
    // If they have tags, show papers from any of those tags
    query = query.in('tag', profile.interested_tags);
  }

  if (profile.custom_keywords?.length > 0) {
    // We could combine with OR, but Supabase SDK .in() and .textSearch() are AND by default.
    // For a simple engine, let's just use the tags. If they only have keywords, use textSearch.
    if (!profile.interested_tags?.length) {
      query = query.textSearch('search_vector', profile.custom_keywords.join(' | '));
    }
  }

  query = query.order('created_at', { ascending: false }).limit(20);

  const { data, error } = await query;
  if (error || !data) return getFeedPapers();

  const items = data.map(normalizePaper);
  return withListMetadata(items, null); // Disable pagination for recommendations for now
}

export async function getPapersByCategory(category, options = {}) {
  return getFeedPapers({ ...options, tag: category });
}

export async function getPapersByIds(ids = []) {
  if (!Array.isArray(ids) || ids.length === 0) return [];

  const papers = await getFeedPapers({ ids, limit: ids.length });
  return orderRowIds(papers, ids);
}

export async function getPaperDetails(id) {
  if (!id) return null;
  const response = await fetchJson('paper', { query: { id } });
  return normalizePaper(response?.paper || null);
}

export async function getAuthorDetails(authorId, authorName) {
  if (!authorId && !authorName) return null;
  const response = await fetchJson('authors', { query: { id: authorId, name: authorName } });
  return normalizeAuthor(response?.author || null);
}

export async function getJournalDetails(journalName) {
  if (!journalName) return null;
  const response = await fetchJson('journals', { query: { name: journalName } });
  return response?.journal || null;
}

export async function searchPapers(query, options = {}) {
  if (!query || !query.trim()) return withListMetadata([], null);
  const response = await fetchJson('search', {
    query: {
      q: query,
      limit: options.limit ?? DEFAULT_LIMIT,
      cursor: options.cursor,
      sort: options.sort || 'newest',
    },
  });

  const items = (response?.items || []).map(normalizePaper).filter(Boolean);
  return withListMetadata(items, response?.next_cursor || null);
}

export async function getBookmarks() {
  const token = await loadBookmarkToken();
  if (!token) return [];

  const response = await fetchJson('bookmarks', {
    method: 'GET',
    token,
  });

  return response?.bookmarks || [];
}

export async function addBookmark(paperId) {
  const token = await loadBookmarkToken();
  if (!token) throw new Error('You must be signed in to save bookmarks.');

  const response = await fetchJson('bookmarks', {
    method: 'POST',
    token,
    body: { paper_id: paperId },
  });

  return response?.bookmarks || [];
}

export async function removeBookmark(paperId) {
  const token = await loadBookmarkToken();
  if (!token) throw new Error('You must be signed in to save bookmarks.');

  const response = await fetchJson('bookmarks', {
    method: 'DELETE',
    token,
    query: { paper_id: paperId },
  });

  return response?.bookmarks || [];
}

export async function syncBookmarks(bookmarkIds) {
  const token = await loadBookmarkToken();
  if (!token) throw new Error('You must be signed in to sync bookmarks.');

  const response = await fetchJson('bookmarks', {
    method: 'PUT',
    token,
    body: { bookmarks: bookmarkIds },
  });

  return response?.bookmarks || [];
}


