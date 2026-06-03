import { abstractFromInvertedIndex, fetchOpenAlexWorkByDoi, fetchOpenAlexWorkById } from '../_shared/openalex.js';
import { createServiceClient, jsonResponse } from '../_shared/catalog.js';

function shortOpenAlexId(raw) {
  if (!raw) return null;
  return raw.replace('https://openalex.org/', '');
}

function buildPaper(work, storySummary = null) {
  const workId = shortOpenAlexId(work.id) || crypto.randomUUID();
  const firstAuthor = work.authorships?.[0]?.author;
  const firstAuthorId = shortOpenAlexId(firstAuthor?.id);
  const concepts = (work.concepts || []).map((concept) => concept.display_name).filter(Boolean);
  const allAuthors = (work.authorships || [])
    .map((entry) => entry.author?.display_name)
    .filter(Boolean)
    .slice(0, 8)
    .join(', ');

  return {
    id: `openalex:${workId}`,
    title: work.display_name || 'Untitled',
    authors: allAuthors || null,
    author_id: firstAuthorId ? `openalex:${firstAuthorId}` : null,
    year: work.publication_year ? String(work.publication_year) : null,
    journal: work.primary_location?.source?.display_name || null,
    abstract: abstractFromInvertedIndex(work.abstract_inverted_index),
    full_abstract: null,
    tag: concepts[0] || null,
    image_url: null,
    pdf_url: work.best_oa_location?.pdf_url || null,
    doi: work.doi ? work.doi.replace('https://doi.org/', '') : null,
    story_headline: null,
    story_content: storySummary || null,
    story_tags: concepts.length ? concepts : null,
    research_sections: null,
    citation_count: work.cited_by_count || 0,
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
    const openalexId = body?.openalex_id?.trim();

    if (!doi && !openalexId) {
      return jsonResponse({ error: 'Provide doi or openalex_id' }, 400);
    }

    const mailto = Deno.env.get('OPENALEX_MAILTO') || undefined;
    const work = doi
      ? await fetchOpenAlexWorkByDoi(doi, mailto)
      : await fetchOpenAlexWorkById(openalexId, mailto);

    if (!work) {
      return jsonResponse({ error: 'Paper not found in OpenAlex' }, 404);
    }

    const client = createServiceClient();
    const firstAuthor = work.authorships?.[0]?.author;
    const firstInstitution = work.authorships?.[0]?.institutions?.[0]?.display_name || null;

    if (firstAuthor?.id) {
      const authorId = shortOpenAlexId(firstAuthor.id);
      const authorPayload = {
        id: `openalex:${authorId}`,
        name: firstAuthor.display_name || 'Unknown Author',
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
