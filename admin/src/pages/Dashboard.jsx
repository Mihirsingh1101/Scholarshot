import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Edit, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 50;
  const navigate = useNavigate();

  useEffect(() => {
    fetchPapers(page);
  }, [page]);

  const fetchPapers = async (pageIndex) => {
    setLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('papers')
        .select('*')
        .order('created_at', { ascending: false })
        .range(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE - 1);
        
      if (err) throw err;
      setPapers(data || []);
      setHasMore(data?.length === PAGE_SIZE);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this paper?")) return;
    try {
      const { error: err } = await supabase.from('papers').delete().eq('id', id);
      if (err) throw err;
      setPapers(papers.filter(p => p.id !== id));
    } catch (err) {
      alert("Error deleting paper: " + err.message);
    }
  };

  const handleEdit = (paper) => {
    navigate(`/editor/${paper.id}`, { state: { paper } });
  };

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Overview of all papers in your database.</p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/search')}>
          Import New Paper
        </button>
      </div>
      
      {error && <div style={{ color: 'var(--danger)', marginBottom: '24px' }}>Error: {error}</div>}

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-light)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '13px' }}>Title</th>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '13px' }}>Journal</th>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '13px' }}>Year</th>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '13px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="4" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading papers...</td>
              </tr>
            ) : papers.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No papers in database. Import one from the Search tab!</td>
              </tr>
            ) : (
              papers.map(paper => (
                <tr key={paper.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td style={{ padding: '16px', maxWidth: '300px' }}>
                    <div style={{ fontWeight: '600', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{paper.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{paper.authors}</div>
                  </td>
                  <td style={{ padding: '16px', fontSize: '14px' }}>{paper.journal || '-'}</td>
                  <td style={{ padding: '16px', fontSize: '14px' }}>{paper.year || '-'}</td>
                  <td style={{ padding: '16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      <button className="btn-secondary" style={{ padding: '8px' }} onClick={() => handleEdit(paper)}>
                        <Edit size={16} />
                      </button>
                      <button className="btn-danger" style={{ padding: '8px' }} onClick={() => handleDelete(paper.id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px' }}>
        <button 
          className="btn-secondary" 
          disabled={page === 0 || loading} 
          onClick={() => setPage(p => Math.max(0, p - 1))}
        >
          Previous
        </button>
        <span style={{ color: 'var(--text-secondary)' }}>Page {page + 1}</span>
        <button 
          className="btn-secondary" 
          disabled={!hasMore || loading} 
          onClick={() => setPage(p => p + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
