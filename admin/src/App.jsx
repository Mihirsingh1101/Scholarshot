import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Search, Settings, BookOpen } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import SearchImport from './pages/SearchImport';
import EnrichmentEditor from './pages/EnrichmentEditor';
import AdminSettings from './pages/AdminSettings';

function Sidebar() {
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
        <NavItem to="/search" icon={Search} label="Search & Import" />
        <NavItem to="/settings" icon={Settings} label="Settings" />
      </nav>
      
      <div style={{ marginTop: 'auto', padding: '16px', borderTop: '1px solid var(--border-light)', fontSize: '12px', color: 'var(--text-muted)' }}>
        Connected to Supabase
      </div>
    </div>
  );
}

function Layout() {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/search" element={<SearchImport />} />
          <Route path="/editor/:id?" element={<EnrichmentEditor />} />
          <Route path="/settings" element={<AdminSettings />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}

export default App;
