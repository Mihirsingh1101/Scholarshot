import { useState, useEffect } from 'react';
import { Save, Key } from 'lucide-react';

export default function AdminSettings() {
  const [openAiKey, setOpenAiKey] = useState('');
  const [scopusKey, setScopusKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const key = localStorage.getItem('scholarshot_openai_key');
    if (key) setOpenAiKey(key);
    const sKey = localStorage.getItem('scholarshot_scopus_key');
    if (sKey) setScopusKey(sKey);
  }, []);

  const handleSave = () => {
    localStorage.setItem('scholarshot_openai_key', openAiKey);
    localStorage.setItem('scholarshot_scopus_key', scopusKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="animate-in">
      <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>Admin Settings</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Configure your API keys and admin preferences.</p>
      
      <div className="glass-panel" style={{ padding: '32px', maxWidth: '600px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <Key color="var(--accent-primary)" />
          <h2 style={{ fontSize: '18px', fontWeight: '600' }}>AI Provider (OpenAI)</h2>
        </div>
        
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Your OpenAI API key is stored securely in your browser's Local Storage. It is never sent to our servers.
        </p>

        <div className="form-group" style={{ marginBottom: '32px' }}>
          <label className="form-label">OpenAI API Key</label>
          <input 
            type="password" 
            className="glass-input" 
            placeholder="sk-..." 
            value={openAiKey}
            onChange={e => setOpenAiKey(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <Key color="var(--accent-primary)" />
          <h2 style={{ fontSize: '18px', fontWeight: '600' }}>Elsevier Scopus API</h2>
        </div>
        
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Your Scopus API key for fetching authentic academic metadata. Stored securely in Local Storage.
        </p>

        <div className="form-group">
          <label className="form-label">Scopus API Key</label>
          <input 
            type="password" 
            className="glass-input" 
            placeholder="Enter Scopus API Key..." 
            value={scopusKey}
            onChange={e => setScopusKey(e.target.value)}
          />
        </div>

        <button className="btn-primary" onClick={handleSave}>
          <Save size={18} />
          {saved ? 'Saved Successfully!' : 'Save Keys'}
        </button>
      </div>
    </div>
  );
}
