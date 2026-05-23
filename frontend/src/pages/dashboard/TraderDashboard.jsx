import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { farmerCropAPI, orderAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// ── Icons ─────────────────────────────────────────────────
const ShopIcon      = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28}}><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>;
const BoxIcon       = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28}}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;
const ChatIcon      = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
const AlertIcon     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28}}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const MarketIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28}}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const AnalyticsIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28}}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;

const StatCard = ({ label, value, color, Icon }) => (
  <div className="stat-card">
    <div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
    <div className={`stat-icon ${color}`}><Icon /></div>
  </div>
);

export default function TraderDashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [stats, setStats] = useState({ crops: 0, orders: 0, pending: 0, completed: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [cropsRes, ordersRes] = await Promise.all([
          farmerCropAPI ? farmerCropAPI.getAll({ limit: 1 }) : Promise.resolve({ data: { date: { total: 0 } } }),
          orderAPI.getMyOrders({ limit: 100 }),
        ]);
        const orders = ordersRes.data?.date?.orders || ordersRes.data?.date || [];
        const arr = Array.isArray(orders) ? orders : [];
        setStats({
          crops:     cropsRes.data?.date?.total || 0,
          orders:    arr.length,
          pending:   arr.filter(o => o.status === 'pending').length,
          completed: arr.filter(o => o.status === 'completed').length,
        });
      } catch {}
      setLoading(false);
    };
    fetchStats();
  }, []);

  const navCards = [
    { label: 'Marketplace',     sub: 'Browse available crops',   to: '/dashboard/marketplace',   color: '#4caf50', Icon: ShopIcon },
    { label: 'My Orders',       sub: 'Track your orders',        to: '/dashboard/orders',         color: '#42a5f5', Icon: BoxIcon },
    { label: 'Official Market', sub: 'View official products',   to: '/dashboard/official-market',color: '#ab47bc', Icon: MarketIcon },
    { label: 'Messages',        sub: 'Chat with farmers',        to: '/dashboard/messages',       color: '#26c6da', Icon: ChatIcon },
    { label: 'Complaints',      sub: 'Submit a complaint',       to: '/dashboard/complaints',     color: '#ef5350', Icon: AlertIcon },
    { label: 'Analytics',       sub: 'Your activity overview',   to: '/dashboard/analytics',      color: '#ff9800', Icon: AnalyticsIcon },
  ];

  return (
    <div className="fade-up">
      {/* Welcome */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontWeight: 800, fontSize: 22 }}>
          Welcome back, {user?.userName?.split(' ')[0] || 'Trader'}
        </div>
        <div style={{ color: 'var(--text-3)', fontSize: 14, marginTop: 4 }}>
          Here's what's happening on your dashboard today
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <div style={{ textAlign:'center', padding:40 }}><span className="spinner" style={{ width:28, height:28, margin:'0 auto' }} /></div>
      ) : (
        <div className="stats-grid" style={{ marginBottom: 28 }}>
          <StatCard label="Available Crops" value={stats.crops || '—'} color="green" Icon={() => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:18,height:18}}><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>} />
          <StatCard label="My Orders"       value={stats.orders}    color="blue"   Icon={() => <BoxIcon />} />
          <StatCard label="Pending"         value={stats.pending}   color="orange" Icon={() => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:18,height:18}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>} />
          <StatCard label="Completed"       value={stats.completed} color="green"  Icon={() => <svg viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" style={{width:18,height:18}}><polyline points="20 6 9 17 4 12"/></svg>} />
        </div>
      )}

      {/* Navigation Cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14 }}>
        {navCards.map(card => (
          <div
            key={card.to}
            className="card"
            style={{ cursor:'pointer', borderLeft:`3px solid ${card.color}`, padding:'20px 22px', display:'flex', alignItems:'center', gap:16, transition:'transform .15s,box-shadow .15s' }}
            onClick={() => nav(card.to)}
            onMouseEnter={e => { e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 6px 20px rgba(0,0,0,.12)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow=''; }}
          >
            <div style={{ color: card.color, flexShrink: 0 }}><card.Icon /></div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{card.label}</div>
              <div style={{ fontSize: 12, color:'var(--text-3)', marginTop: 3 }}>{card.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
