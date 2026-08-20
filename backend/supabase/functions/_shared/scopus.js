export async function fetchScopusWorkByDoi(doi, apiKey) {
  const normalized = doi.replace(/^https?:\/\/doi\.org\//, '');
  const url = `https://api.elsevier.com/content/search/scopus?query=DOI(${encodeURIComponent(normalized)})`;

  const response = await fetch(url, {
    headers: {
      'X-ELS-APIKey': apiKey,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Scopus DOI lookup failed: ${response.status}`);
  }

  const data = await response.json();
  const entries = data?.['search-results']?.entry || [];
  if (entries.length === 0) return null;
  return entries[0];
}

export async function fetchScopusWorkById(scopusId, apiKey) {
  const normalized = scopusId.replace('SCOPUS_ID:', '');
  const url = `https://api.elsevier.com/content/search/scopus?query=SCOPUS_ID(${encodeURIComponent(normalized)})`;

  const response = await fetch(url, {
    headers: {
      'X-ELS-APIKey': apiKey,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Scopus ID lookup failed: ${response.status}`);
  }

  const data = await response.json();
  const entries = data?.['search-results']?.entry || [];
  if (entries.length === 0) return null;
  return entries[0];
}
