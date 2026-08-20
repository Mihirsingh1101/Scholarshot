import React, { useState, useEffect } from 'react';
import { Search, PenSquare, ExternalLink, Save, Sparkles, ArrowLeft, Plus, Trash2, Edit2, Database, AlertTriangle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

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

export default function PapersManager() {
  const initialPaper = {
    id: '', title: '', authors: '', author_id: '', year: '', journal: '', doi: '', tag: '', abstract: '', full_abstract: '',
    story_headline: '', story_content: '', story_tags: '',
    image_url: '', pdf_url: '', citation_count: 0,
    _authorName: '', _authorInst: '',
    authors_list: [],
    journal_details: { name: '', publisher: '', issn: '', impact_factor: '', about_text: '', cover_image_url: '' }
  };

  const [view, setView] = useState(() => localStorage.getItem('pm_view') || 'list');
  const [mode, setMode] = useState(() => localStorage.getItem('pm_mode') || 'database'); // 'hybrid', 'manual', 'database'
  
  // Hybrid Search State
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Database Mode State
  const [dbPapers, setDbPapers] = useState([]);
  const [dbTotalCount, setDbTotalCount] = useState(0);
  const [dbPage, setDbPage] = useState(0);
  const [dbSearchQuery, setDbSearchQuery] = useState('');
  const [dbLoading, setDbLoading] = useState(false);
  const PAGE_SIZE = 50;

  // Editor State
  const [paper, setPaper] = useState(() => {
    const saved = localStorage.getItem('pm_paper');
    return saved ? JSON.parse(saved) : initialPaper;
  });
  const [researchSections, setResearchSections] = useState(() => {
    const saved = localStorage.getItem('pm_sections');
    return saved ? JSON.parse(saved) : [{ title: 'Abstract', content: '' }];
  });

  const [loadingAI, setLoadingAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    localStorage.setItem('pm_view', view);
    localStorage.setItem('pm_mode', mode);
    localStorage.setItem('pm_paper', JSON.stringify(paper));
    localStorage.setItem('pm_sections', JSON.stringify(researchSections));
  }, [view, mode, paper, researchSections]);

  // ─── DATABASE MODE LOGIC ────────────────────────────────────────────────────────
  const fetchDatabaseRecords = async (pageIndex = 0, search = '') => {
    setDbLoading(true);
    setError(null);
    try {
      let query = supabase.from('papers').select('*', { count: 'exact' });
      if (search.trim()) {
        query = query.ilike('title', `%${search}%`);
      }
      query = query.order('created_at', { ascending: false })
                   .range(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE - 1);
      
      const { data, count, error: dbErr } = await query;
      if (dbErr) throw dbErr;
      
      setDbPapers(data || []);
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

  const handleEditDbRecord = (record) => {
    setPaper({
      ...initialPaper,
      ...record,
      authors_list: Array.isArray(record.authors_list) ? record.authors_list : [],
      journal_details: { name: record.journal || '', publisher: '', issn: '', impact_factor: '', about_text: '', cover_image_url: '' }
    });
    setResearchSections(Array.isArray(record.research_sections) ? record.research_sections : [{ title: 'Background', content: '' }]);
    setSaveSuccess(false);
    setView('editor');
  };

  const handleDeleteDbRecord = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this paper?")) return;
    try {
      const { error: delErr } = await supabase.from('papers').delete().eq('id', id);
      if (delErr) throw delErr;
      fetchDatabaseRecords(dbPage, dbSearchQuery);
    } catch (err) {
      alert("Delete failed: " + err.message);
    }
  };

  const calculateMissingFields = (p) => {
    const missing = [];
    if (!p.abstract && !p.full_abstract) missing.push('Abstract');
    if (!p.journal) missing.push('Journal');
    if (!p.image_url) missing.push('Image');
    if (!p.story_headline) missing.push('Story');
    if (!p.authors_list || p.authors_list.length === 0) missing.push('Authors List');
    return missing;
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
      const url = `https://api.elsevier.com/content/search/scopus?query=${encodeURIComponent(query)}&count=10`;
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

  const handleDraftPaper = (work) => {
    const workId = work['dc:identifier']?.replace('SCOPUS_ID:', '') || `work-${Date.now()}`;
    const authorsStr = work['dc:creator'] || '';
    const firstAuthorName = authorsStr.split(',')[0] || '';
    const firstInst = work['affiliation']?.[0]?.['affilname'] || '';
  
    const allAuthors = authorsStr;
    const pubYear = work['prism:coverDate'] ? work['prism:coverDate'].split('-')[0] : '';
    const doi = work['prism:doi'] || '';
    const abstract = work['dc:description'] || ''; 
  
    const authorsList = [{
      id: `manual-auth-${Date.now()}`,
      name: firstAuthorName,
      institution: firstInst,
      verified: false,
      avatar_url: '',
      bio: '',
      stats: '{}',
      publications: '[]',
      co_authors: '[]',
      citations_by_year: '[]'
    }];

    const journalName = work['prism:publicationName'] || '';
    const issnText = work['prism:issn'] || work['prism:eIssn'] || '';
    
    const journalDetails = {
      name: journalName,
      publisher: '',
      issn: issnText,
      impact_factor: '',
      about_text: '',
      cover_image_url: '',
      subject_areas: '[]',
      publishing_timeline: '[]',
      indexing: '[]'
    };

    setPaper({
      id: `scopus:${workId}`,
      title: work['dc:title'] || 'Untitled',
      authors: allAuthors || '',
      author_id: null,
      year: pubYear,
      journal: journalName,
      abstract: abstract,
      full_abstract: abstract,
      tag: '',
      image_url: '',
      pdf_url: '',
      doi: doi,
      story_headline: '',
      story_content: '',
      story_tags: '',
      citation_count: parseInt(work['citedby-count']) || 0,
      _authorName: firstAuthorName || 'Unknown',
      _authorInst: firstInst,
      authors_list: authorsList,
      journal_details: journalDetails
    });
    setResearchSections([{ title: 'Abstract', content: abstract }]);
    setSaveSuccess(false);
    setView('editor');
  };

  const startManual = () => {
    setPaper({ ...initialPaper, id: `manual-${Date.now()}` });
    setResearchSections([{ title: 'Background', content: '' }]);
    setSaveSuccess(false);
    setView('editor');
  };

  // ─── EDITOR LOGIC ──────────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setPaper(prev => ({ ...prev, [name]: value }));
  };

  const handleJournalChange = (e) => {
    const { name, value } = e.target;
    setPaper(prev => ({
      ...prev,
      journal_details: { ...prev.journal_details, [name]: value }
    }));
  };

  const handleAuthorChange = (index, field, value) => {
    const newAuthors = [...(paper.authors_list || [])];
    newAuthors[index] = { ...newAuthors[index], [field]: value };
    setPaper(prev => ({ ...prev, authors_list: newAuthors }));
  };

  const removeAuthor = (index) => {
    const newAuthors = [...(paper.authors_list || [])];
    newAuthors.splice(index, 1);
    setPaper(prev => ({ ...prev, authors_list: newAuthors }));
  };

  const handleSectionChange = (index, field, value) => {
    const newSections = [...researchSections];
    newSections[index][field] = value;
    setResearchSections(newSections);
  };

  const addSection = () => setResearchSections([...researchSections, { title: '', content: '' }]);
  const removeSection = (index) => setResearchSections(researchSections.filter((_, i) => i !== index));

  const handleAIEnrich = async () => {
    const apiKey = localStorage.getItem('scholarshot_openai_key');
    if (!apiKey) {
      alert("Please set your OpenAI API Key in the Settings page first.");
      return;
    }

    if (!paper.abstract) {
      alert("An abstract is required for the AI to generate the story.");
      return;
    }

    setLoadingAI(true);
    setError(null);

    const prompt = `
You are an expert science communicator.
Here is a research paper abstract:
"""
${paper.abstract}
"""

Please generate the following in strict JSON format (do not include markdown block ticks like \`\`\`json):
{
  "story_headline": "A catchy, simple headline (max 10 words)",
  "story_content": "An engaging, simple explanation of the paper for a general audience (150-250 words)",
  "story_tags": ["tag1", "tag2", "tag3"],
  "research_sections": [
    { "title": "Background", "content": "..." },
    { "title": "Methodology", "content": "..." },
    { "title": "Results", "content": "..." },
    { "title": "Conclusion", "content": "..." }
  ]
}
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
      const content = data.choices[0].message.content;
      
      let parsed;
      try {
        const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
        parsed = JSON.parse(cleanContent);
      } catch (e) {
        console.error("Failed to parse JSON:", content);
        throw new Error('OpenAI returned invalid JSON');
      }

      setPaper(prev => ({
        ...prev,
        story_headline: parsed.story_headline || '',
        story_content: parsed.story_content || '',
        story_tags: Array.isArray(parsed.story_tags) ? parsed.story_tags.join(', ') : '',
      }));
      if (parsed.research_sections && parsed.research_sections.length > 0) {
        setResearchSections(parsed.research_sections);
      }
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
      const safeParse = (str, fallback) => { try { return JSON.parse(str); } catch { return fallback; } };

      // 1. Upsert Journal
      if (paper.journal_details && paper.journal_details.name) {
        const jRow = {
          name: paper.journal_details.name,
          publisher: paper.journal_details.publisher || null,
          issn: paper.journal_details.issn || null,
          impact_factor: paper.journal_details.impact_factor || null,
          about_text: paper.journal_details.about_text || null,
          cover_image_url: paper.journal_details.cover_image_url || null,
          subject_areas: safeParse(paper.journal_details.subject_areas, []),
          publishing_timeline: safeParse(paper.journal_details.publishing_timeline, []),
          indexing: safeParse(paper.journal_details.indexing, [])
        };
        const { error: jErr } = await supabase.from('journals').upsert(jRow, { onConflict: 'name' });
        if (jErr) throw new Error("Journal save failed: " + jErr.message);
      }

      // 2. Upsert Authors
      if (paper.authors_list && paper.authors_list.length > 0) {
        const authorRows = paper.authors_list.map(a => ({
          id: a.id,
          name: a.name,
          institution: a.institution || null,
          verified: a.verified || false,
          avatar_url: a.avatar_url || null,
          bio: a.bio || null,
          stats: safeParse(a.stats, null),
          publications: safeParse(a.publications, []),
          co_authors: safeParse(a.co_authors, []),
          citations_by_year: safeParse(a.citations_by_year, [])
        }));
        const { error: aErr } = await supabase.from('authors').upsert(authorRows, { onConflict: 'id' });
        if (aErr) throw new Error("Authors save failed: " + aErr.message);
      }

      // 3. Save Paper
      let finalTags = paper.story_tags;
      if (typeof finalTags === 'string') {
        finalTags = finalTags.split(',').map(t => t.trim()).filter(Boolean);
      }

      const minimalAuthorsList = (paper.authors_list || []).map(a => ({ id: a.id, name: a.name }));

      const row = {
        id: paper.id,
        title: paper.title,
        authors: paper.authors,
        author_id: paper.author_id || null,
        authors_list: minimalAuthorsList,
        year: paper.year ? parseInt(paper.year, 10) : null,
        journal: paper.journal_details?.name || paper.journal,
        abstract: paper.abstract,
        full_abstract: paper.full_abstract || paper.abstract,
        tag: paper.tag,
        image_url: paper.image_url,
        pdf_url: paper.pdf_url,
        doi: paper.doi,
        story_headline: paper.story_headline,
        story_content: paper.story_content,
        story_tags: finalTags,
        research_sections: researchSections,
        citation_count: paper.citation_count || 0
      };

      const { error: dbError } = await supabase.from('papers').upsert(row);
      if (dbError) throw new Error("Paper save failed: " + dbError.message);
      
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
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Paper Editor</h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleAIEnrich} className="btn-secondary" disabled={loadingAI}>
              <Sparkles size={18} color="var(--accent-primary)" />
              {loadingAI ? 'Generating...' : 'AI Generate Story/Research'}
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
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>Core Metadata</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div><label>Paper ID (Unique)</label><input type="text" name="id" value={paper.id} onChange={handleChange} className="glass-input" /></div>
            <div><label>Title</label><input type="text" name="title" value={paper.title} onChange={handleChange} className="glass-input" /></div>
            <div><label>Authors String</label><input type="text" name="authors" value={paper.authors} onChange={handleChange} className="glass-input" /></div>
            <div><label>Primary Author ID</label><input type="text" name="author_id" value={paper.author_id} onChange={handleChange} className="glass-input" /></div>
            <div><label>Journal</label><input type="text" name="journal" value={paper.journal} onChange={handleChange} className="glass-input" /></div>
            <div><label>Year</label><input type="text" name="year" value={paper.year} onChange={handleChange} className="glass-input" /></div>
            <div><label>DOI</label><input type="text" name="doi" value={paper.doi} onChange={handleChange} className="glass-input" /></div>
            <div><label>Category Tag</label><input type="text" name="tag" value={paper.tag} onChange={handleChange} className="glass-input" /></div>
            <div><label>Image URL</label><input type="text" name="image_url" value={paper.image_url} onChange={handleChange} className="glass-input" /></div>
            <div><label>PDF URL</label><input type="text" name="pdf_url" value={paper.pdf_url} onChange={handleChange} className="glass-input" /></div>
            <div><label>Citation Count</label><input type="number" name="citation_count" value={paper.citation_count} onChange={handleChange} className="glass-input" /></div>
          </div>
          
          <div><label>Abstract (Required for AI)</label><textarea name="abstract" value={paper.abstract} onChange={handleChange} className="glass-input" rows={4} /></div>

          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px', marginTop: '16px' }}>Journal Details (Auto-upserts)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div><label>Journal Name (Unique ID)</label><input type="text" name="name" value={paper.journal_details?.name || ''} onChange={handleJournalChange} className="glass-input" /></div>
            <div><label>Publisher</label><input type="text" name="publisher" value={paper.journal_details?.publisher || ''} onChange={handleJournalChange} className="glass-input" /></div>
            <div><label>ISSN</label><input type="text" name="issn" value={paper.journal_details?.issn || ''} onChange={handleJournalChange} className="glass-input" /></div>
            <div><label>Impact Factor</label><input type="text" name="impact_factor" value={paper.journal_details?.impact_factor || ''} onChange={handleJournalChange} className="glass-input" /></div>
            <div style={{ gridColumn: 'span 2' }}><label>About Text</label><textarea name="about_text" value={paper.journal_details?.about_text || ''} onChange={handleJournalChange} className="glass-input" rows={2} /></div>
          </div>

          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px', marginTop: '16px' }}>Authors List (Auto-upserts)</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>These authors will be created/updated in the Authors table when you save this paper.</p>
          {(paper.authors_list || []).map((auth, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '12px', backgroundColor: 'var(--bg-light)', borderRadius: '8px', marginBottom: '8px' }}>
              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div><label style={{ fontSize: '11px' }}>Author ID (Unique)</label><input type="text" value={auth.id} onChange={e => handleAuthorChange(idx, 'id', e.target.value)} className="glass-input" /></div>
                <div><label style={{ fontSize: '11px' }}>Name</label><input type="text" value={auth.name} onChange={e => handleAuthorChange(idx, 'name', e.target.value)} className="glass-input" /></div>
                <div><label style={{ fontSize: '11px' }}>Institution</label><input type="text" value={auth.institution} onChange={e => handleAuthorChange(idx, 'institution', e.target.value)} className="glass-input" /></div>
                <div><label style={{ fontSize: '11px' }}>Avatar URL</label><input type="text" value={auth.avatar_url} onChange={e => handleAuthorChange(idx, 'avatar_url', e.target.value)} className="glass-input" /></div>
              </div>
              <button onClick={() => removeAuthor(idx)} className="btn-secondary" style={{ color: 'var(--danger)', marginTop: '22px' }}><Trash2 size={18} /></button>
            </div>
          ))}
          <button onClick={() => setPaper(prev => ({ ...prev, authors_list: [...(prev.authors_list || []), { id: `manual-${Date.now()}`, name: '', institution: '', avatar_url: '' }] }))} className="btn-secondary" style={{ alignSelf: 'flex-start' }}><Plus size={18} /> Add Author</button>
          
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px', marginTop: '16px' }}>Story Mode</h2>
          <div><label>Story Headline</label><input type="text" name="story_headline" value={paper.story_headline} onChange={handleChange} className="glass-input" /></div>
          <div><label>Story Content</label><textarea name="story_content" value={paper.story_content} onChange={handleChange} className="glass-input" rows={4} /></div>
          <div><label>Story Tags (comma separated)</label><input type="text" name="story_tags" value={paper.story_tags} onChange={handleChange} className="glass-input" /></div>

          <h2 style={{ fontSize: '18px', fontWeight: 'bold', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px', marginTop: '16px' }}>Research Mode (Sections)</h2>
          {researchSections.map((sec, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input type="text" placeholder="Section Title" value={sec.title} onChange={e => handleSectionChange(idx, 'title', e.target.value)} className="glass-input" />
                <textarea placeholder="Section Content" value={sec.content} onChange={e => handleSectionChange(idx, 'content', e.target.value)} className="glass-input" rows={3} />
              </div>
              <button onClick={() => removeSection(idx)} className="btn-secondary" style={{ color: 'var(--danger)' }}><Trash2 size={18} /></button>
            </div>
          ))}
          <button onClick={addSection} className="btn-secondary" style={{ alignSelf: 'flex-start' }}><Plus size={18} /> Add Section</button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Papers Manager</h1>
      </div>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Manage existing papers or fetch new ones from Scopus.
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
          <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '12px' }}>Create Paper Manually</h3>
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
                placeholder="Search for papers, topics, or authors..." 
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
            {results.map((work) => {
              const pubYear = work['prism:coverDate'] ? work['prism:coverDate'].split('-')[0] : '';
              return (
              <div key={work['dc:identifier'] || Math.random()} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '4px' }}>{work['dc:title']}</h3>
                  <p style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: '600' }}>{pubYear} • {work['prism:publicationName'] || 'Unknown Journal'}</p>
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button className="btn-primary" onClick={() => handleDraftPaper(work)}>
                    <PenSquare size={16} /> Draft in Editor
                  </button>
                  {work['prism:doi'] && (
                    <a href={`https://doi.org/${work['prism:doi']}`} target="_blank" rel="noreferrer" className="btn-secondary" style={{ textDecoration: 'none' }}>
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
            <h2 style={{ fontSize: '18px', fontWeight: 'bold' }}>Total Papers in Database: {dbTotalCount}</h2>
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
                placeholder="Search existing papers by title..." 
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
            {dbPapers.map((p) => {
              const missing = calculateMissingFields(p);
              return (
                <div key={p.id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: missing.length > 0 ? '4px solid var(--warning)' : '4px solid var(--success)' }}>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, paddingRight: '16px' }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '4px' }}>{p.title}</h3>
                      <p style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: '600' }}>
                        {p.year || 'No Year'} • {p.journal || 'Unknown Journal'} • {p.authors || 'Unknown Authors'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-secondary" onClick={() => handleEditDbRecord(p)}>
                        <Edit2 size={16} /> Edit
                      </button>
                      <button className="btn-secondary" onClick={() => handleDeleteDbRecord(p.id)} style={{ color: 'var(--danger)' }}>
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
            {!dbLoading && dbPapers.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>No records found in database.</div>
            )}
          </div>
        </>
      )}

    </div>
  );
}
