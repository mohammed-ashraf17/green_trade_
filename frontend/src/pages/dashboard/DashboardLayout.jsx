import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';

const ADMIN_LINKS = [
  { path: '/dashboard/admin', label: 'Overview', icon: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>' },
  { path: '/dashboard/admin/users', label: 'Users Management', icon: null },
  { path: '/dashboard/admin/orders', label: 'Orders', icon: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>' },
  { path: '/dashboard/admin/payments', label: 'Payments', icon: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>' },
];

const FARMER_LINKS = [
  { path: '/dashboard/farmer', label: 'My Dashboard', icon: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>' },
  { path: '/dashboard/profile', label: 'Profile', icon: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
];

const TRADER_LINKS = [
  { path: '/dashboard/trader', label: 'My Dashboard', icon: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>' },
  { path: '/dashboard/profile', label: 'Profile', icon: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchVal, setSearchVal] = useState('');

  const role = user?.role || 'trader';
  const links = role === 'admin' ? ADMIN_LINKS : role === 'farmer' ? FARMER_LINKS : TRADER_LINKS;

  const handleLogout = async () => {
    try { await authAPI.logout(); } catch {}
    logout();
    navigate('/login');
  };

  const initials = user?.userName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'GT';

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span><svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg></span> Green Trader
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-title">
            {role === 'admin' ? 'Admin Panel' : role === 'farmer' ? 'Farmer' : 'Trader'}
          </div>
          {links.map(link => (
            <button
              key={link.path}
              className={`sidebar-link ${location.pathname === link.path ? 'active' : ''}`}
              onClick={() => navigate(link.path)}
            >
              <span>{link.icon}</span>
              {link.label}
            </button>
          ))}
        </nav>

        <div style={{ padding: '0 12px 12px' }}>
          <button className="sidebar-link" onClick={handleLogout} style={{ color: 'var(--error)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16,display:"inline-block",verticalAlign:"middle",marginRight:6}}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> Logout
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 20 }}><svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg></span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Green Trader</span>
            <nav style={{ display: 'flex', gap: 24, marginLeft: 20 }}>
              {['Home', 'Marketplace', 'Orders', 'Dashboard'].map(n => (
                <span key={n} style={{ fontSize: 14, color: 'var(--text-secondary)', cursor: 'pointer' }}>{n}</span>
              ))}
            </nav>
          </div>

          <div className="topbar-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              placeholder="Search crops, farmers, or products..."
              value={searchVal}
              onChange={e => setSearchVal(e.target.value)}
            />
          </div>

          <div className="topbar-actions">
            <div className="avatar" onClick={() => navigate('/dashboard/profile')}>
              {user?.profilePicture?.secure_url
                ? <img src={user.profilePicture.secure_url} alt="avatar" />
                : initials}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
