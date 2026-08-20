import { fetchScopusWorkByDoi, fetchScopusWorkById } from '../_shared/scopus.js';
import { createServiceClient, jsonResponse, getBearerToken } from '../_shared/catalog.js';

function shortScopusId(raw) {
  if (!raw) return null;
  return raw.replace('SCOPUS_ID:', '');
}

function buildPaper(work, storySummary = null) {
  const workId = shortScopusId(work['dc:identifier']) || crypto.randomUUID();
  const authors = work.author || [];
  const firstAuthor = authors[0];
  const firstAuthorId = firstAuthor?.authid;
  const allAuthors = authors.map((a) => a.authname).filter(Boolean).slice(0, 8).join(', ');

  const pubYear = work['prism:coverDate'] ? work['prism:coverDate'].split('-')[0] : null;

  return {
    id: `scopus:${workId}`,
    title: work['dc:title'] || 'Untitled',
    authors: allAuthors || null,
    author_id: firstAuthorId ? `scopus:${firstAuthorId}` : null,
    year: pubYear,
    journal: work['prism:publicationName'] || null,
    abstract: work['dc:description'] || null,
    full_abstract: null,
    tag: null,
    image_url: null,
    pdf_url: null,
    doi: work['prism:doi'] || null,
    story_headline: null,
    story_content: storySummary || null,
    story_tags: null,
    research_sections: null,
    citation_count: parseInt(work['citedby-count']) || 0,
  };
}

async function fetchSemanticScholarAbstract(doi) {
  const apiKey = Deno.env.get('SEMANTIC_SCHOLAR_API_KEY');
  const normalized = doi.replace(/^https?:\/\/doi\.org\//, '');
  const url = `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(normalized)}?fields=abstract,citationCount,openAccessPdf,url`;

  const headers = {};
  if (apiKey) headers['x-api-key'] = apiKey;

  const response = await fetch(url, { headers });
  if (!response.ok) return null;
  const payload = await response.json();
  return payload?.abstract || null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const body = await req.json();
    const doi = body?.doi?.trim();
    const scopusId = body?.scopus_id?.trim();

    if (!doi && !scopusId) {
      return jsonResponse({ error: 'Provide doi or scopus_id' }, 400);
    }

    const token = getBearerToken(req);
    if (!token) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    const client = createServiceClient();
    const { data: { user }, error: authError } = await client.auth.getUser(token);
    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const { data: adminData } = await client.from('admins').select('email').eq('email', user.email).single();
    if (!adminData) {
      return jsonResponse({ error: 'Forbidden: Admin access required' }, 403);
    }

    const apiKey = Deno.env.get('SCOPUS_API_KEY');
    if (!apiKey) {
      return jsonResponse({ error: 'SCOPUS_API_KEY not configured on server' }, 500);
    }

    const work = doi
      ? await fetchScopusWorkByDoi(doi, apiKey)
      : await fetchScopusWorkById(scopusId, apiKey);

    if (!work) {
      return jsonResponse({ error: 'Paper not found in Scopus' }, 404);
    }

    const client = createServiceClient();
    const authors = work.author || [];
    const firstAuthor = authors[0];
    const firstInstitution = work['affiliation']?.[0]?.['affilname'] || null;

    if (firstAuthor?.authid) {
      const authorPayload = {
        id: `scopus:${firstAuthor.authid}`,
        name: firstAuthor.authname || 'Unknown Author',
        title: null,
        institution: firstInstitution,
        avatar_url: null,
        verified: false,
        bio: null,
        stats: null,
        publications: null,
        co_authors: null,
        citations_by_year: null,
      };

      const { error: authorError } = await client.from('authors').upsert(authorPayload, { onConflict: 'id' });
      if (authorError) throw new Error(`Author upsert failed: ${authorError.message}`);
    }

    const paperPayload = buildPaper(work, body?.story_summary || null);
    if (!paperPayload.abstract && paperPayload.doi) {
      const enrichedAbstract = await fetchSemanticScholarAbstract(paperPayload.doi);
      if (enrichedAbstract) {
        paperPayload.abstract = enrichedAbstract;
      }
    }

    const { error: paperError } = await client.from('papers').upsert(paperPayload, { onConflict: 'id' });
    if (paperError) throw new Error(`Paper upsert failed: ${paperError.message}`);

    return jsonResponse({ ok: true, paper: paperPayload }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return jsonResponse({ error: message }, 500);
  }
});
