import React, { useState, useEffect } from 'react';
import { Search, PenSquare, ExternalLink, Save, Sparkles, ArrowLeft, Database, AlertTriangle, CheckCircle, Edit2, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function AuthorsManager() {
  const [view, setView] = useState('list'); // 'list', 'editor'
  const [mode, setMode] = useState('database'); // 'hybrid', 'manual', 'database'
  
  // Hybrid Search State
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Database Mode State
  const [dbAuthors, setDbAuthors] = useState([]);
  const [dbTotalCount, setDbTotalCount] = useState(0);
  const [dbPage, setDbPage] = useState(0);
  const [dbSearchQuery, setDbSearchQuery] = useState('');
  const [dbLoading, setDbLoading] = useState(false);
  const PAGE_SIZE = 50;

  // Editor State
  const [author, setAuthor] = useState({
    id: '', name: '', title: '', institution: '', avatar_url: '', verified: false, bio: '',
    stats: '', publications: '', co_authors: '', citations_by_year: ''
  });
  const [loadingAI, setLoadingAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // ─── DATABASE MODE LOGIC ────────────────────────────────────────────────────────
  const fetchDatabaseRecords = async (pageIndex = 0, search = '') => {
    setDbLoading(true);
    setError(null);
    try {
      let query = supabase.from('authors').select('*', { count: 'exact' });
      if (search.trim()) {
        query = query.ilike('name', `%${search}%`);
      }
      query = query.order('created_at', { ascending: false })
                   .range(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE - 1);
      
      const { data, count, error: dbErr } = await query;
      if (dbErr) throw dbErr;
      
      setDbAuthors(data || []);
      if (count !== null) setDbTotalCount(count);
      setDbPage(pageIndex);
    } catch (err) {
      setError(err.message);
    } finally {
      setDbLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'database' && view === 'list') {
      fetchDatabaseRecords(dbPage, dbSearchQuery);
    }
  }, [mode, view]);

  const handleDbSearch = (e) => {
    e.preventDefault();
    fetchDatabaseRecords(0, dbSearchQuery);
  };

  const calculateMissingFields = (a) => {
    const missing = [];
    if (!a.avatar_url) missing.push('Avatar');
    if (!a.bio) missing.push('Bio');
    if (!a.institution) missing.push('Institution');
    if (!a.title) missing.push('Title');
    return missing;
  };

  const handleEditDbRecord = (record) => {
    setAuthor({
      id: record.id || '',
      name: record.name || '',
      title: record.title || '',
      institution: record.institution || '',
      avatar_url: record.avatar_url || '',
      verified: !!record.verified,
      bio: record.bio || '',
      stats: typeof record.stats === 'object' ? JSON.stringify(record.stats, null, 2) : (record.stats || '{}'),
      publications: typeof record.publications === 'object' ? JSON.stringify(record.publications, null, 2) : (record.publications || '[]'),
      co_authors: typeof record.co_authors === 'object' ? JSON.stringify(record.co_authors, null, 2) : (record.co_authors || '[]'),
      citations_by_year: typeof record.citations_by_year === 'object' ? JSON.stringify(record.citations_by_year, null, 2) : (record.citations_by_year || '[]')
    });
    setSaveSuccess(false);
    setView('editor');
  };

  const handleDeleteDbRecord = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this author?")) return;
    try {
      const { error: delErr } = await supabase.from('authors').delete().eq('id', id);
      if (delErr) throw delErr;
      fetchDatabaseRecords(dbPage, dbSearchQuery);
    } catch (err) {
      alert("Delete failed: " + err.message);
    }
  };

  // ─── HYBRID SEARCH ─────────────────────────────────────────────────────────────
  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    const apiKey = localStorage.getItem('scholarshot_scopus_key') || import.meta.env.VITE_SCOPUS_API_KEY;
    if (!apiKey) {
      alert("Please set your Scopus API Key in the Settings page first.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const url = `https://api.elsevier.com/content/search/author?query=${encodeURIComponent(query)}&count=10`;
      const response = await fetch(url, {
        headers: {
          'X-ELS-APIKey': apiKey,
          'Accept': 'application/json'
        }
      });
      if (!response.ok) throw new Error(`Scopus fetch failed: ${response.status}`);
      
      const data = await response.json();
      setResults(data?.['search-results']?.entry || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDraftAuthor = (auth) => {
    const authId = auth['dc:identifier']?.replace('AUTHOR_ID:', '') || `auth-${Date.now()}`;
    const name = auth['preferred-name'] ? `${auth['preferred-name'].given || ''} ${auth['preferred-name'].surname || ''}` : (auth['dc:title'] || '');
    const inst = auth['affiliation-current']?.['affiliation-name'] || '';

    setAuthor({
      id: `scopus:${authId}`,
      name: name.trim(),
      title: '',
      institution: inst,
      avatar_url: '',
      verified: false,
      bio: '',
      stats: JSON.stringify({
        works_count: parseInt(auth['document-count']) || 0,
        cited_by_count: 0,
        h_index: 0
      }, null, 2),
      publications: '[]',
      co_authors: '[]',
      citations_by_year: '[]'
    });
    
    setSaveSuccess(false);
    setView('editor');
  };

  const startManual = () => {
    setAuthor({
      id: `manual-auth-${Date.now()}`, name: '', title: '', institution: '', avatar_url: '', verified: false, bio: '',
      stats: '{}', publications: '[]', co_authors: '[]', citations_by_year: '[]'
    });
    setSaveSuccess(false);
    setView('editor');
  };

  // ─── EDITOR LOGIC ──────────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAuthor(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleAIEnrich = async () => {
    const apiKey = localStorage.getItem('scholarshot_openai_key');
    if (!apiKey) {
      alert("Please set your OpenAI API Key in the Settings page first.");
      return;
    }

    if (!author.name) {
      alert("A name is required for the AI to generate a bio.");
      return;
    }

    setLoadingAI(true);
    setError(null);

    const prompt = `
Write a professional, concise academic biography (max 100 words) for a researcher named "${author.name}". 
They are affiliated with "${author.institution}". 
Base it strictly on this data, keeping it general but professional. Output ONLY the raw text for the bio, no markdown.
`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        })
      });

      if (!response.ok) throw new Error('OpenAI API request failed');
      const data = await response.json();
      const content = data.choices[0].message.content.trim();
      
      setAuthor(prev => ({ ...prev, bio: content }));
    } catch (err) {
      setError("AI Generation failed: " + err.message);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaveSuccess(false);
    
    try {
      const safeParse = (str, fallback) => {
        try { return JSON.parse(str); } catch { return fallback; }
      };

      const row = {
        id: author.id,
        name: author.name,
        title: author.title || null,
        institution: author.institution || null,
        avatar_url: author.avatar_url || null,
        verified: author.verified,
        bio: author.bio || null,
        stats: safeParse(author.stats, null),
        publications: safeParse(author.publications, []),
        co_authors: safeParse(author.co_authors, []),
        citations_by_year: safeParse(author.citations_by_year, [])
      };

      const { error: dbError } = await supabase.from('authors').upsert(row, { onConflict: 'id' });
      if (dbError) throw dbError;
      
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ─── RENDERERS ─────────────────────────────────────────────────────────────────
  if (view === 'editor') {
    return (
      <div className="animate-in" style={{ paddingBottom: '80px' }}>
        <button onClick={() => setView('list')} className="btn-secondary" style={{ marginBottom: '24px' }}>
          <ArrowLeft size={18} /> Back to Search/Database
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Author Editor</h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleAIEnrich} className="btn-secondary" disabled={loadingAI}>
              <Sparkles size={18} color="var(--accent-primary)" />
              {loadingAI ? 'Generating...' : 'AI Generate Bio'}
            </button>
            <button onClick={handleSave} className="btn-primary" disabled={saving}>
              <Save size={18} />
              {saving ? 'Saving...' : 'Save to Database'}
            </button>
          </div>
        </div>

        {error && <div style={{ color: 'var(--danger)', marginBottom: '20px' }}>Error: {error}</div>}
        {saveSuccess && <div style={{ color: 'green', marginBottom: '20px', padding: '12px', backgroundColor: '#ecfdf5', borderRadius: '8px' }}>Successfully saved to database!</div>}

        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>Basic Information</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div><label>Author ID (Unique)</label><input type="text" name="id" value={author.id} onChange={handleChange} className="glass-input" /></div>
            <div><label>Name</label><input type="text" name="name" value={author.name} onChange={handleChange} className="glass-input" /></div>
            <div><label>Title</label><input type="text" name="title" value={author.title} onChange={handleChange} className="glass-input" placeholder="e.g. Professor of Computer Science" /></div>
            <div><label>Institution</label><input type="text" name="institution" value={author.institution} onChange={handleChange} className="glass-input" /></div>
            <div style={{ gridColumn: 'span 2' }}><label>Avatar URL</label><input type="text" name="avatar_url" value={author.avatar_url} onChange={handleChange} className="glass-input" /></div>
          </div>
          
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '8px' }}>
              <input type="checkbox" name="verified" checked={author.verified} onChange={handleChange} />
              Verified Author (Blue Checkmark)
            </label>
          </div>

          <div><label>Bio</label><textarea name="bio" value={author.bio} onChange={handleChange} className="glass-input" rows={4} /></div>
          
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px', marginTop: '16px' }}>JSON Data Fields</h2>
          <div><label>Stats (JSON Object)</label><textarea name="stats" value={author.stats} onChange={handleChange} className="glass-input" rows={4} style={{ fontFamily: 'monospace' }} /></div>
          <div><label>Publications (JSON Array)</label><textarea name="publications" value={author.publications} onChange={handleChange} className="glass-input" rows={3} style={{ fontFamily: 'monospace' }} /></div>
          <div><label>Co-Authors (JSON Array)</label><textarea name="co_authors" value={author.co_authors} onChange={handleChange} className="glass-input" rows={3} style={{ fontFamily: 'monospace' }} /></div>
          <div><label>Citations By Year (JSON Array)</label><textarea name="citations_by_year" value={author.citations_by_year} onChange={handleChange} className="glass-input" rows={3} style={{ fontFamily: 'monospace' }} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Authors Manager</h1>
      </div>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Manage existing authors or fetch new ones from Scopus.
      </p>

      <div style={{ display: 'flex', gap: '16px', marginBottom: '32px' }}>
        <button className={mode === 'database' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMode('database')}>
          <Database size={16} style={{ marginRight: 6 }} /> Database View
        </button>
        <button className={mode === 'hybrid' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMode('hybrid')}>
          Hybrid (Search API)
        </button>
        <button className={mode === 'manual' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMode('manual')}>
          Manual (Create Blank)
        </button>
      </div>

      {mode === 'manual' && (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '12px' }}>Create Author Manually</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Open an empty editor form to write all details manually.</p>
          <button className="btn-primary" onClick={startManual} style={{ margin: '0 auto' }}>
            <PenSquare size={18} /> Open Blank Editor
          </button>
        </div>
      )}

      {mode === 'hybrid' && (
        <>
          <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px' }}>
              <input 
                type="text" 
                className="glass-input" 
                placeholder="Search for authors by name..." 
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={loading}>
                <Search size={18} /> {loading ? 'Searching...' : 'Search Scopus'}
              </button>
            </form>
          </div>

          {error && <div style={{ color: 'var(--danger)', marginBottom: '24px' }}>Error: {error}</div>}
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {results.map((auth) => {
              const name = auth['preferred-name'] ? `${auth['preferred-name'].given || ''} ${auth['preferred-name'].surname || ''}` : (auth['dc:title'] || '');
              return (
              <div key={auth['dc:identifier'] || Math.random()} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '4px' }}>{name.trim()}</h3>
                  <p style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: '600' }}>
                    {auth['affiliation-current']?.['affiliation-name'] || 'Unknown Institution'} • {auth['document-count'] || 0} works
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button className="btn-primary" onClick={() => handleDraftAuthor(auth)}>
                    <PenSquare size={16} /> Draft in Editor
                  </button>
                  {auth['prism:url'] && (
                    <a href={auth['prism:url']} target="_blank" rel="noreferrer" className="btn-secondary" style={{ textDecoration: 'none' }}>
                      <ExternalLink size={16} /> View Source
                    </a>
                  )}
                </div>
              </div>
            )})}
            {!loading && results.length === 0 && !error && query && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>No results found.</div>
            )}
          </div>
        </>
      )}

      {mode === 'database' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold' }}>Total Authors in Database: {dbTotalCount}</h2>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-secondary" onClick={() => fetchDatabaseRecords(Math.max(0, dbPage - 1), dbSearchQuery)} disabled={dbPage === 0 || dbLoading}>
                Previous Page
              </button>
              <span style={{ alignSelf: 'center', fontSize: '14px', fontWeight: 'bold' }}>Page {dbPage + 1}</span>
              <button className="btn-secondary" onClick={() => fetchDatabaseRecords(dbPage + 1, dbSearchQuery)} disabled={(dbPage + 1) * PAGE_SIZE >= dbTotalCount || dbLoading}>
                Next Page
              </button>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px' }}>
            <form onSubmit={handleDbSearch} style={{ display: 'flex', gap: '12px' }}>
              <input 
                type="text" 
                className="glass-input" 
                placeholder="Search existing authors by name..." 
                value={dbSearchQuery}
                onChange={e => setDbSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={dbLoading}>
                <Search size={18} /> {dbLoading ? 'Loading...' : 'Search Database'}
              </button>
            </form>
          </div>

          {error && <div style={{ color: 'var(--danger)', marginBottom: '24px' }}>Error: {error}</div>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {dbAuthors.map((a) => {
              const missing = calculateMissingFields(a);
              return (
                <div key={a.id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: missing.length > 0 ? '4px solid var(--warning)' : '4px solid var(--success)' }}>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, paddingRight: '16px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '4px' }}>{a.name}</h3>
                      <p style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: '600' }}>
                        {a.institution || 'Unknown Institution'} • {a.title || 'No Title'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-secondary" onClick={() => handleEditDbRecord(a)}>
                        <Edit2 size={16} /> Edit
                      </button>
                      <button className="btn-secondary" onClick={() => handleDeleteDbRecord(a.id)} style={{ color: 'var(--danger)' }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {missing.length > 0 ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--warning)', fontSize: '12px', fontWeight: 'bold', marginTop: '4px' }}>
                      <AlertTriangle size={14} /> Missing Data: {missing.join(', ')}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--success)', fontSize: '12px', fontWeight: 'bold', marginTop: '4px' }}>
                      <CheckCircle size={14} /> 100% Complete
                    </div>
                  )}

                </div>
              );
            })}
            {!dbLoading && dbAuthors.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>No records found in database.</div>
            )}
          </div>
        </>
      )}

    </div>
  );
}
