import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OPENALEX_MAILTO = process.env.OPENALEX_MAILTO;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const arg = (name, fallback) => {
  const found = process.argv.find((x) => x.startsWith(`--${name}=`));
  if (!found) return fallback;
  return found.split('=').slice(1).join('=');
};

const maxPages = Number(arg('pages', 3));
const perPage = Number(arg('perPage', 25));
const query = arg('query', 'machine learning');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fromInvertedIndex(inverted) {
  if (!inverted || typeof inverted !== 'object') return null;
  const positions = [];
  for (const [word, indexes] of Object.entries(inverted)) {
    if (!Array.isArray(indexes)) continue;
    for (const idx of indexes) {
      positions.push([idx, word]);
    }
  }
  if (positions.length === 0) return null;
  positions.sort((a, b) => a[0] - b[0]);
  return positions.map((x) => x[1]).join(' ');
}

function mapAuthor(authorObj, institutionHint) {
  const rawId = authorObj?.id || '';
  const shortId = rawId.includes('/') ? rawId.split('/').pop() : rawId || `author-${Date.now()}`;
  return {
    id: `openalex:${shortId}`,
    name: authorObj?.display_name || 'Unknown Author',
    title: null,
    institution: institutionHint || null,
    avatar_url: null,
    verified: false,
    bio: null,
    stats: null,
    publications: null,
    co_authors: null,
    citations_by_year: null,
  };
}

function mapPaper(work) {
  const workShort = work?.id?.split('/').pop() || `work-${Date.now()}`;
  const firstAuthor = work?.authorships?.[0]?.author;
  const firstAuthorId = firstAuthor?.id?.split('/').pop();
  const firstInst = work?.authorships?.[0]?.institutions?.[0]?.display_name || null;

  const allAuthors = (work?.authorships || [])
    .map((a) => a?.author?.display_name)
    .filter(Boolean)
    .slice(0, 8)
    .join(', ');

  const concepts = (work?.concepts || []).slice(0, 5).map((c) => c?.display_name).filter(Boolean);

  const doi = work?.doi ? work.doi.replace('https://doi.org/', '') : null;

  return {
    id: `openalex:${workShort}`,
    title: work?.display_name || 'Untitled',
    authors: allAuthors || null,
    author_id: firstAuthorId ? `openalex:${firstAuthorId}` : null,
    year: work?.publication_year ? String(work.publication_year) : null,
    journal: work?.primary_location?.source?.display_name || null,
    abstract: fromInvertedIndex(work?.abstract_inverted_index),
    full_abstract: null,
    tag: concepts[0] || null,
    image_url: null,
    pdf_url: work?.best_oa_location?.pdf_url || null,
    doi,
    story_headline: null,
    story_content: null,
    story_tags: concepts.length ? concepts : null,
    research_sections: null,
    citation_count: work?.cited_by_count ?? 0,
    _first_author: firstAuthor,
    _first_inst: firstInst,
  };
}

async function fetchOpenAlex(cursor) {
  const params = new URLSearchParams();
  params.set('per-page', String(perPage));
  params.set('cursor', cursor || '*');
  params.set('search', query);
  params.set('filter', 'type:article,has_abstract:true');
  if (OPENALEX_MAILTO) params.set('mailto', OPENALEX_MAILTO);

  const url = `https://api.openalex.org/works?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAlex fetch failed: ${response.status} ${body}`);
  }
  return response.json();
}

async function upsertBatch(rows) {
  if (rows.length === 0) return;

  const authors = [];
  const papers = [];
  const seenAuthor = new Set();

  for (const w of rows) {
    const p = mapPaper(w);
    papers.push({
      id: p.id,
      title: p.title,
      authors: p.authors,
      author_id: p.author_id,
      year: p.year,
      journal: p.journal,
      abstract: p.abstract,
      full_abstract: p.full_abstract,
      tag: p.tag,
      image_url: p.image_url,
      pdf_url: p.pdf_url,
      doi: p.doi,
      story_headline: p.story_headline,
      story_content: p.story_content,
      story_tags: p.story_tags,
      research_sections: p.research_sections,
      citation_count: p.citation_count,
    });

    if (p._first_author?.id) {
      const mapped = mapAuthor(p._first_author, p._first_inst);
      if (!seenAuthor.has(mapped.id)) {
        seenAuthor.add(mapped.id);
        authors.push(mapped);
      }
    }
  }

  if (authors.length) {
    const { error } = await supabase.from('authors').upsert(authors, { onConflict: 'id' });
    if (error) throw new Error(`Author upsert failed: ${error.message}`);
  }

  if (papers.length) {
    const { error } = await supabase.from('papers').upsert(papers, { onConflict: 'id' });
    if (error) throw new Error(`Paper upsert failed: ${error.message}`);
  }
}

async function main() {
  let cursor = '*';
  let importedPapers = 0;

  for (let page = 1; page <= maxPages; page += 1) {
    console.log(`Fetching OpenAlex page ${page}/${maxPages}...`);
    const data = await fetchOpenAlex(cursor);

    const rows = data?.results || [];
    if (!rows.length) {
      console.log('No more rows. Stopping.');
      break;
    }

    await upsertBatch(rows);
    importedPapers += rows.length;

    cursor = data?.meta?.next_cursor;
    if (!cursor) {
      console.log('No next cursor. Stopping.');
      break;
    }

    await sleep(200);
  }

  console.log(`Done. Imported/updated approximately ${importedPapers} papers.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
