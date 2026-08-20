import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Search, Settings, BookOpen, LogOut } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import PapersManager from './pages/PapersManager';
import AuthorsManager from './pages/AuthorsManager';
import JournalsManager from './pages/JournalsManager';
import AdminSettings from './pages/AdminSettings';
import Login from './pages/Login';
import { supabase } from './lib/supabaseClient';

function Sidebar({ onLogout }) {
  const location = useLocation();
  
  const NavItem = ({ to, icon: Icon, label }) => {
    const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));
    return (
      <Link 
        to={to} 
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
          borderRadius: '8px',
          color: isActive ? '#fff' : 'var(--text-secondary)',
          backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
          textDecoration: 'none',
          fontWeight: isActive ? '600' : '500',
          transition: 'all 0.2s',
          marginBottom: '4px'
        }}
      >
        <Icon size={20} />
        {label}
      </Link>
    );
  };

  return (
    <div className="sidebar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', marginBottom: '32px' }}>
        <div style={{ background: 'var(--accent-gradient)', padding: '8px', borderRadius: '8px' }}>
          <BookOpen size={24} color="white" />
        </div>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'white', letterSpacing: '0.5px' }}>
          Scholarshot<br/><span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Admin Panel</span>
        </h2>
      </div>
      
      <nav style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <NavItem to="/" icon={LayoutDashboard} label="Dashboard" />
        <NavItem to="/papers" icon={Search} label="Papers" />
        <NavItem to="/authors" icon={Search} label="Authors" />
        <NavItem to="/journals" icon={Search} label="Journals" />
        <NavItem to="/settings" icon={Settings} label="Settings" />
      </nav>
      
      <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
        <button 
          onClick={onLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 16px',
            width: '100%',
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            textAlign: 'left'
          }}
        >
          <LogOut size={20} />
          Sign Out
        </button>
      </div>
    </div>
  );
}

function Layout({ onLogout }) {
  return (
    <div className="app-container">
      <Sidebar onLogout={onLogout} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/papers" element={<PapersManager />} />
          <Route path="/authors" element={<AuthorsManager />} />
          <Route path="/journals" element={<JournalsManager />} />
          <Route path="/settings" element={<AdminSettings />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'white' }}>Loading...</div>;
  }

  if (!session) {
    return <Login onLogin={setSession} />;
  }

  return (
    <BrowserRouter>
      <Layout onLogout={handleLogout} />
    </BrowserRouter>
  );
}

export default App;
