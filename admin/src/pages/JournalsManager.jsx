import React, { useState, useEffect } from 'react';
import { Search, PenSquare, ExternalLink, Save, Sparkles, ArrowLeft, Database, AlertTriangle, CheckCircle, Edit2, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function JournalsManager() {
  const [view, setView] = useState('list');
  const [mode, setMode] = useState('database');
  
  // Hybrid Search State
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Database Mode State
  const [dbJournals, setDbJournals] = useState([]);
  const [dbTotalCount, setDbTotalCount] = useState(0);
  const [dbPage, setDbPage] = useState(0);
  const [dbSearchQuery, setDbSearchQuery] = useState('');
  const [dbLoading, setDbLoading] = useState(false);
  const PAGE_SIZE = 50;

  // Editor State
  const [journal, setJournal] = useState({
    id: '', name: '', issn: '', publisher: '', impact_factor: '',
    subject_areas: '[]', publishing_timeline: '[]', indexing: '[]',
    about_text: '', cover_image_url: ''
  });
  const [loadingAI, setLoadingAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // ─── DATABASE MODE LOGIC ────────────────────────────────────────────────────────
  const fetchDatabaseRecords = async (pageIndex = 0, search = '') => {
    setDbLoading(true);
    setError(null);
    try {
      let query = supabase.from('journals').select('*', { count: 'exact' });
      if (search.trim()) {
        query = query.ilike('name', `%${search}%`);
      }
      query = query.order('created_at', { ascending: false })
                   .range(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE - 1);
      
      const { data, count, error: dbErr } = await query;
      if (dbErr) throw dbErr;
      
      setDbJournals(data || []);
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

  const calculateMissingFields = (j) => {
    const missing = [];
    if (!j.cover_image_url) missing.push('Cover Image');
    if (!j.about_text) missing.push('About Text');
    if (!j.impact_factor) missing.push('Impact Factor');
    if (!j.publisher) missing.push('Publisher');
    return missing;
  };

  const handleEditDbRecord = (record) => {
    setJournal({
      id: record.id || '',
      name: record.name || '',
      issn: record.issn || '',
      publisher: record.publisher || '',
      impact_factor: record.impact_factor || '',
      subject_areas: typeof record.subject_areas === 'object' ? JSON.stringify(record.subject_areas, null, 2) : (record.subject_areas || '[]'),
      publishing_timeline: typeof record.publishing_timeline === 'object' ? JSON.stringify(record.publishing_timeline, null, 2) : (record.publishing_timeline || '[]'),
      indexing: typeof record.indexing === 'object' ? JSON.stringify(record.indexing, null, 2) : (record.indexing || '[]'),
      about_text: record.about_text || '',
      cover_image_url: record.cover_image_url || ''
    });
    setSaveSuccess(false);
    setView('editor');
  };

  const handleDeleteDbRecord = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this journal?")) return;
    try {
      const { error: delErr } = await supabase.from('journals').delete().eq('id', id);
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
      const url = `https://api.elsevier.com/content/serial/title?title=${encodeURIComponent(query)}&count=10`;
      const response = await fetch(url, {
        headers: {
          'X-ELS-APIKey': apiKey,
          'Accept': 'application/json'
        }
      });
      if (!response.ok) throw new Error(`Scopus fetch failed: ${response.status}`);
      
      const data = await response.json();
      setResults(data?.['serial-metadata-response']?.entry || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDraftJournal = (source) => {
    const sourceId = source['dc:identifier']?.replace('SCOPUS_ID:', '') || `src-${Date.now()}`;
    const issnText = source['prism:issn'] || source['prism:eIssn'] || '';
    
    const snip = source['SNIPList']?.['SNIP']?.[0]?.['$'] || '';
    const sjr = source['SJRList']?.['SJR']?.[0]?.['$'] || '';
    const impactStr = snip ? `SNIP: ${snip} | SJR: ${sjr}` : '';

    setJournal({
      id: `scopus:${sourceId}`,
      name: source['dc:title'] || '',
      issn: issnText,
      publisher: source['dc:publisher'] || '',
      impact_factor: impactStr,
      subject_areas: JSON.stringify(source['subject-area']?.map(c => c['$']) || [], null, 2),
      publishing_timeline: '[]',
      indexing: JSON.stringify(source['coverageStartYear'] ? [`Coverage: ${source['coverageStartYear']} - ${source['coverageEndYear'] || 'Present'}`] : [], null, 2),
      about_text: '',
      cover_image_url: ''
    });
    
    setSaveSuccess(false);
    setView('editor');
  };

  const startManual = () => {
    setJournal({
      id: '', name: '', issn: '', publisher: '', impact_factor: '',
      subject_areas: '[]', publishing_timeline: '[]', indexing: '[]', about_text: '', cover_image_url: ''
    });
    setSaveSuccess(false);
    setView('editor');
  };

  // ─── EDITOR LOGIC ──────────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setJournal(prev => ({ ...prev, [name]: value }));
  };

  const handleAIEnrich = async () => {
    const apiKey = localStorage.getItem('scholarshot_openai_key');
    if (!apiKey) {
      alert("Please set your OpenAI API Key in the Settings page first.");
      return;
    }

    if (!journal.name) {
      alert("A journal name is required for the AI to generate about text.");
      return;
    }

    setLoadingAI(true);
    setError(null);

    const prompt = `
Write a professional "About" section (max 100 words) for an academic journal named "${journal.name}". 
Publisher: "${journal.publisher}".
Make it sound formal and appropriate for a research app. Output ONLY the raw text, no markdown.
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
      
      setJournal(prev => ({ ...prev, about_text: content }));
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
        name: journal.name,
        issn: journal.issn || null,
        publisher: journal.publisher || null,
        impact_factor: journal.impact_factor || null,
        subject_areas: safeParse(journal.subject_areas, []),
        publishing_timeline: safeParse(journal.publishing_timeline, []),
        indexing: safeParse(journal.indexing, []),
        about_text: journal.about_text || null,
        cover_image_url: journal.cover_image_url || null
      };

      if (journal.id && !journal.id.startsWith('scopus:')) {
         row.id = journal.id;
      }

      const { error: dbError } = await supabase.from('journals').upsert(row, { onConflict: 'name' });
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
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Journal Editor</h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleAIEnrich} className="btn-secondary" disabled={loadingAI}>
              <Sparkles size={18} color="var(--accent-primary)" />
              {loadingAI ? 'Generating...' : 'AI Generate About Text'}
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
            <div><label>Journal Name (Must be Unique)</label><input type="text" name="name" value={journal.name} onChange={handleChange} className="glass-input" /></div>
            <div><label>ISSN</label><input type="text" name="issn" value={journal.issn} onChange={handleChange} className="glass-input" /></div>
            <div><label>Publisher</label><input type="text" name="publisher" value={journal.publisher} onChange={handleChange} className="glass-input" /></div>
            <div><label>Impact Factor</label><input type="text" name="impact_factor" value={journal.impact_factor} onChange={handleChange} className="glass-input" /></div>
            <div style={{ gridColumn: 'span 2' }}><label>Cover Image URL</label><input type="text" name="cover_image_url" value={journal.cover_image_url} onChange={handleChange} className="glass-input" /></div>
          </div>
          
          <div><label>About Text</label><textarea name="about_text" value={journal.about_text} onChange={handleChange} className="glass-input" rows={4} /></div>
          
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px', marginTop: '16px' }}>JSON Data Fields</h2>
          <div><label>Subject Areas (JSON Array)</label><textarea name="subject_areas" value={journal.subject_areas} onChange={handleChange} className="glass-input" rows={3} style={{ fontFamily: 'monospace' }} /></div>
          <div><label>Publishing Timeline (JSON Array)</label><textarea name="publishing_timeline" value={journal.publishing_timeline} onChange={handleChange} className="glass-input" rows={3} style={{ fontFamily: 'monospace' }} /></div>
          <div><label>Indexing (JSON Array)</label><textarea name="indexing" value={journal.indexing} onChange={handleChange} className="glass-input" rows={3} style={{ fontFamily: 'monospace' }} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Journals Manager</h1>
      </div>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Manage existing journals or fetch new ones from Scopus.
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
          <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '12px' }}>Create Journal Manually</h3>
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
                placeholder="Search for journals by name..." 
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
            {results.map((src) => (
              <div key={src['dc:identifier'] || Math.random()} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '4px' }}>{src['dc:title']}</h3>
                  <p style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: '600' }}>
                    {src['dc:publisher'] || 'Unknown Publisher'} • {src['prism:eIssn'] || src['prism:issn'] || 'No ISSN'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button className="btn-primary" onClick={() => handleDraftJournal(src)}>
                    <PenSquare size={16} /> Draft in Editor
                  </button>
                  {src['prism:url'] && (
                    <a href={src['prism:url']} target="_blank" rel="noreferrer" className="btn-secondary" style={{ textDecoration: 'none' }}>
                      <ExternalLink size={16} /> View Source
                    </a>
                  )}
                </div>
              </div>
            ))}
            {!loading && results.length === 0 && !error && query && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>No results found.</div>
            )}
          </div>
        </>
      )}

      {mode === 'database' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold' }}>Total Journals in Database: {dbTotalCount}</h2>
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
                placeholder="Search existing journals by name..." 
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
            {dbJournals.map((j) => {
              const missing = calculateMissingFields(j);
              return (
                <div key={j.id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: missing.length > 0 ? '4px solid var(--warning)' : '4px solid var(--success)' }}>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, paddingRight: '16px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '4px' }}>{j.name}</h3>
                      <p style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: '600' }}>
                        {j.publisher || 'Unknown Publisher'} • IF: {j.impact_factor || 'N/A'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-secondary" onClick={() => handleEditDbRecord(j)}>
                        <Edit2 size={16} /> Edit
                      </button>
                      <button className="btn-secondary" onClick={() => handleDeleteDbRecord(j.id)} style={{ color: 'var(--danger)' }}>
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
            {!dbLoading && dbJournals.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>No records found in database.</div>
            )}
          </div>
        </>
      )}

    </div>
  );
}
