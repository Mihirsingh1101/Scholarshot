export function abstractFromInvertedIndex(inverted) {
  if (!inverted || typeof inverted !== 'object') return null;

  const positions = [];
  for (const [word, indexes] of Object.entries(inverted)) {
    if (!Array.isArray(indexes)) continue;
    for (const idx of indexes) {
      positions.push([idx, word]);
    }
  }

  if (positions.length === 0) return null;
  positions.sort((left, right) => left[0] - right[0]);
  return positions.map((entry) => entry[1]).join(' ');
}

export async function fetchOpenAlexWorkByDoi(doi, mailto) {
  const normalized = doi.replace(/^https?:\/\/doi\.org\//, '');
  const query = mailto ? `?mailto=${encodeURIComponent(mailto)}` : '';
  const url = `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(normalized)}${query}`;

  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`OpenAlex DOI lookup failed: ${response.status}`);

  return response.json();
}

export async function fetchOpenAlexWorkById(openalexId, mailto) {
  const normalized = openalexId.startsWith('https://') ? openalexId : `https://openalex.org/${openalexId}`;
  const query = mailto ? `?mailto=${encodeURIComponent(mailto)}` : '';
  const url = `https://api.openalex.org/works/${encodeURIComponent(normalized)}${query}`;

  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`OpenAlex id lookup failed: ${response.status}`);

  return response.json();
}
