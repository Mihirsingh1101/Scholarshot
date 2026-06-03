import { useState } from 'react';
import { Search, ExternalLink, PenSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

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

export default function SearchImport() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('per-page', '10');
      params.set('search', query);
      params.set('filter', 'type:article,has_abstract:true');

      const url = `https://api.openalex.org/works?${params.toString()}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`OpenAlex fetch failed: ${response.status}`);
      
      const data = await response.json();
      setResults(data?.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDraftPaper = (work) => {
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
  
    const mappedPaper = {
      id: `openalex:${workShort}`,
      title: work?.display_name || 'Untitled',
      authors: allAuthors || '',
      author_id: firstAuthorId ? `openalex:${firstAuthorId}` : null,
      year: work?.publication_year ? String(work.publication_year) : '',
      journal: work?.primary_location?.source?.display_name || '',
      abstract: fromInvertedIndex(work?.abstract_inverted_index) || '',
      tag: concepts[0] || '',
      image_url: '',
      pdf_url: work?.best_oa_location?.pdf_url || '',
      doi: doi || '',
      // For author insert
      _authorName: firstAuthor?.display_name || 'Unknown',
      _authorInst: firstInst,
    };

    // Pass mapped paper to editor
    navigate('/editor/new', { state: { paper: mappedPaper } });
  };

  return (
    <div className="animate-in">
      <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>Search & Import</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Find papers from OpenAlex and import them to your database.</p>
      
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px' }}>
          <input 
            type="text" 
            className="glass-input" 
            placeholder="Search for papers, topics, or authors..." 
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            <Search size={18} />
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {error && (
        <div style={{ color: 'var(--danger)', marginBottom: '24px' }}>
          Error: {error}
        </div>
      )}
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {results.map((work) => (
          <div key={work.id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '4px' }}>
                {work.display_name}
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: '600' }}>
                {work.publication_year} • {work.primary_location?.source?.display_name || 'Unknown Journal'}
              </p>
            </div>
            
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {fromInvertedIndex(work.abstract_inverted_index) || 'No abstract available.'}
            </p>

            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button 
                className="btn-primary" 
                onClick={() => handleDraftPaper(work)}
              >
                <PenSquare size={16} />
                Draft & Enrich
              </button>
              {work.doi && (
                <a 
                  href={work.doi} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="btn-secondary"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={16} />
                  View Source
                </a>
              )}
            </div>
          </div>
        ))}

        {!loading && results.length === 0 && !error && query && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>
            No results found. Try a different search term.
          </div>
        )}
      </div>
    </div>
  );
}
