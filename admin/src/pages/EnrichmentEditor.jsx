import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Save, Sparkles, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function EnrichmentEditor() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { id } = useParams(); // If we came from the Dashboard for an existing paper

  // Form State
  const [paper, setPaper] = useState({
    title: '', authors: '', year: '', journal: '', doi: '', tag: '', abstract: '',
    story_headline: '', story_content: '', story_tags: '',
    image_url: '', pdf_url: '',
    _authorName: '', _authorInst: ''
  });
  const [researchSections, setResearchSections] = useState([{ title: 'Abstract', content: '' }]);
  
  const [loadingAI, setLoadingAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // If drafted from search, use the state
    if (state?.paper) {
      const p = { ...state.paper };
      if (Array.isArray(p.story_tags)) {
        p.story_tags = p.story_tags.join(', ');
      }
      setPaper(prev => ({ ...prev, ...p }));
      setResearchSections(p.research_sections || [{ title: 'Abstract', content: p.abstract || '' }]);
    } else if (id && id !== 'new') {
      // TODO: Fetch from Supabase if editing an existing paper
    }
  }, [state, id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPaper(prev => ({ ...prev, [name]: value }));
  };

  const handleSectionChange = (index, field, value) => {
    const newSections = [...researchSections];
    newSections[index][field] = value;
    setResearchSections(newSections);
  };

  const addSection = () => {
    setResearchSections([...researchSections, { title: '', content: '' }]);
  };

  const removeSection = (index) => {
    setResearchSections(researchSections.filter((_, i) => i !== index));
  };

  const handleAIEnrich = async () => {
    const apiKey = localStorage.getItem('scholarshot_openai_key');
    if (!apiKey) {
      alert("Please set your OpenAI API Key in the Settings page first.");
      navigate('/settings');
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

Please generate the following in strict JSON format:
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
          messages: [
            { role: 'system', content: 'You always respond with valid JSON only.' },
            { role: 'user', content: prompt }
          ],
          response_format: { type: "json_object" }
        })
      });

      if (!response.ok) throw new Error("OpenAI API error");
      const data = await response.json();
      const content = JSON.parse(data.choices[0].message.content);

      setPaper(prev => ({
        ...prev,
        story_headline: content.story_headline || prev.story_headline,
        story_content: content.story_content || prev.story_content,
        story_tags: Array.isArray(content.story_tags) ? content.story_tags.join(', ') : prev.story_tags
      }));

      if (Array.isArray(content.research_sections) && content.research_sections.length > 0) {
        setResearchSections(content.research_sections);
      }
    } catch (err) {
      console.error(err);
      setError("AI Enrichment failed. Check your API key or try again.");
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      // 1. Upsert Author if we have author info
      if (paper.author_id && paper._authorName) {
        const { error: authorErr } = await supabase.from('authors').upsert({
          id: paper.author_id,
          name: paper._authorName,
          institution: paper._authorInst || null,
        }, { onConflict: 'id' });
        if (authorErr) throw authorErr;
      }

      // 2. Format tags
      let storyTagsArray = [];
      if (Array.isArray(paper.story_tags)) {
        storyTagsArray = paper.story_tags;
      } else if (typeof paper.story_tags === 'string' && paper.story_tags.trim() !== '') {
        storyTagsArray = paper.story_tags.split(',').map(s => s.trim()).filter(Boolean);
      }

      // 3. Upsert Paper
      const paperData = {
        id: paper.id,
        title: paper.title,
        authors: paper.authors,
        author_id: paper.author_id || null,
        year: paper.year,
        journal: paper.journal,
        abstract: paper.abstract,
        tag: paper.tag,
        image_url: paper.image_url || null,
        pdf_url: paper.pdf_url || null,
        doi: paper.doi || null,
        story_headline: paper.story_headline || null,
        story_content: paper.story_content || null,
        story_tags: storyTagsArray.length > 0 ? storyTagsArray : null,
        research_sections: researchSections.length > 0 ? researchSections : null
      };

      const { error: paperErr } = await supabase.from('papers').upsert(paperData, { onConflict: 'id' });
      if (paperErr) throw paperErr;

      alert("Successfully saved to database!");
      navigate('/'); // Go back to dashboard
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <button onClick={() => navigate(-1)} className="btn-secondary" style={{ padding: '8px' }}>
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Enrichment Editor</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Edit details manually or use AI to enrich the content.</p>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginBottom: '24px' }}>
        <button className="btn-secondary" style={{ color: 'var(--accent-secondary)' }} onClick={handleAIEnrich} disabled={loadingAI}>
          <Sparkles size={18} />
          {loadingAI ? 'Generating...' : 'Enrich with AI'}
        </button>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={18} />
          {saving ? 'Saving...' : 'Publish to Database'}
        </button>
      </div>

      {error && (
        <div style={{ color: 'var(--danger)', marginBottom: '24px', padding: '16px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
          Error: {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Left Column: Base Data */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '24px', color: 'var(--accent-primary)' }}>Base Metadata</h2>
          
          <div className="form-group">
            <label className="form-label">Title</label>
            <textarea className="glass-input" name="title" value={paper.title} onChange={handleChange} rows={2} />
          </div>
          <div className="form-group">
            <label className="form-label">Authors</label>
            <input type="text" className="glass-input" name="authors" value={paper.authors} onChange={handleChange} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Year</label>
              <input type="text" className="glass-input" name="year" value={paper.year} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Journal</label>
              <input type="text" className="glass-input" name="journal" value={paper.journal} onChange={handleChange} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Tag (Category)</label>
              <input type="text" className="glass-input" name="tag" value={paper.tag} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">DOI</label>
              <input type="text" className="glass-input" name="doi" value={paper.doi} onChange={handleChange} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Image URL</label>
            <input type="text" className="glass-input" name="image_url" value={paper.image_url} onChange={handleChange} placeholder="https://..." />
          </div>
          <div className="form-group">
            <label className="form-label">Abstract</label>
            <textarea className="glass-input" name="abstract" value={paper.abstract} onChange={handleChange} rows={6} />
          </div>
        </div>

        {/* Right Column: Enrichment Data */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '24px', color: 'var(--accent-secondary)' }}>Story Mode Enrichment</h2>
            
            <div className="form-group">
              <label className="form-label">Story Headline</label>
              <input type="text" className="glass-input" name="story_headline" value={paper.story_headline} onChange={handleChange} placeholder="A catchy headline..." />
            </div>
            <div className="form-group">
              <label className="form-label">Story Content (Summary)</label>
              <textarea className="glass-input" name="story_content" value={paper.story_content} onChange={handleChange} rows={6} placeholder="Simplified explanation..." />
            </div>
            <div className="form-group">
              <label className="form-label">Story Tags (comma separated)</label>
              <input type="text" className="glass-input" name="story_tags" value={paper.story_tags} onChange={handleChange} placeholder="tag1, tag2, tag3" />
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--accent-secondary)' }}>Research Sections</h2>
              <button className="btn-secondary" onClick={addSection} style={{ padding: '6px 12px', fontSize: '12px' }}>
                <Plus size={14} /> Add Section
              </button>
            </div>
            
            {researchSections.map((section, idx) => (
              <div key={idx} style={{ marginBottom: '20px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <input 
                    type="text" 
                    className="glass-input" 
                    style={{ flex: 1, marginRight: '12px', fontWeight: 'bold' }} 
                    placeholder="Section Title"
                    value={section.title}
                    onChange={(e) => handleSectionChange(idx, 'title', e.target.value)}
                  />
                  <button className="btn-danger" onClick={() => removeSection(idx)} title="Remove Section">
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea 
                  className="glass-input" 
                  rows={4} 
                  placeholder="Section Content"
                  value={section.content}
                  onChange={(e) => handleSectionChange(idx, 'content', e.target.value)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
