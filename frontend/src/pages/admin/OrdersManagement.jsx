import React, { useState, useEffect, useRef } from 'react';
import { adminAPI } from '../../services/api';

// ── Icons ─────────────────────────────────────────────────
const SearchIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const RefreshIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>;
const EyeIcon      = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const DotsIcon     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><circle cx="12" cy="5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="19" r="1" fill="currentColor"/></svg>;
const TrashIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

function DropdownMenu({ order, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        className="btn btn-ghost btn-sm"
        style={{ padding: '4px 8px' }}
        onClick={() => setOpen(o => !o)}
      >
        <DotsIcon />
      </button>
      {open && (
        <div style={{
          position: 'absolute', right: 0, top: '100%', zIndex: 100,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 10, boxShadow: 'var(--shadow-lg)', minWidth: 140, overflow: 'hidden',
        }}>
          <button
            style={{ width: '100%', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 13, color: 'var(--text-1)', display: 'flex', alignItems: 'center', gap: 8 }}
            onClick={() => { setOpen(false); window.print(); }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            Print
          </button>
          <button
            style={{ width: '100%', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 13, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 8 }}
            onClick={() => { setOpen(false); onDelete(order._id); }}
          >
            <TrashIcon /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default function OrdersManagement() {
  const [orders, setOrders]   = useState([]);
  const [page, setPage]       = useState(1);
  const [pages, setPages]     = useState(1);
  const [filter, setFilter]   = useState('All');
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast]     = useState(null);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getOrders({
        page, limit: 20,
        status: filter !== 'All' ? filter.toLowerCase() : undefined,
        search: search || undefined,
      });
      const d = data?.date || data?.data || {};
      setOrders(d.orders || []);
      setPages(d.pages || 1);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, filter, search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this order permanently?')) return;
    try {
      await adminAPI.deleteOrder(id);
      setOrders(os => os.filter(o => o._id !== id));
      showToast('Order deleted');
    } catch { showToast('Failed to delete order', 'error'); }
  };

  const getBuyerName = (o) => o.buyer?.userName || o.buyerNameSnapshot || 'Unknown';
  const getSellerName = (o) => o.seller?.userName || o.sellerNameSnapshot || 'Unknown';
  const getCropName  = (o) => o.farmerCrop?.name || o.cropNameSnapshot || '—';

  return (
    <div>
      {toast && (
        <div style={{ position:'fixed', top:20, right:20, zIndex:9999, padding:'12px 20px', borderRadius:10, background: toast.type==='error'?'var(--danger)':'var(--success)', color:'#fff', fontWeight:600, boxShadow:'var(--shadow-lg)' }}>
          {toast.msg}
        </div>
      )}

      <div className="section-header">
        <div className="section-title">Orders Management</div>
      </div>

      {/* Filters */}
      <div className="filter-bar" style={{ marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
          <span style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'var(--text-4)' }}><SearchIcon /></span>
          <input
            className="search-input-sm"
            style={{ paddingLeft: 32, width: '100%' }}
            placeholder="Search farmer, trader, or crop name..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="filter-select" value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}>
          {['All','Pending','Accepted','Completed','Rejected','Cancelled'].map(f => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <button className="btn btn-sm btn-outline" onClick={load} style={{ display:'flex', alignItems:'center', gap:6 }}>
          <RefreshIcon /> Refresh
        </button>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{ textAlign:'center', padding:48 }}><span className="spinner" style={{ width:28, height:28, margin:'0 auto' }} /></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Trader (Buyer)</th>
                  <th>Farmer (Seller)</th>
                  <th>Crop</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th style={{textAlign:"center"}}>Receipt</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id}>
                    <td style={{ fontSize: 11, fontFamily: 'monospace', color:'var(--text-3)' }}>{o._id?.slice(-8)}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <div style={{ width:28, height:28, borderRadius:'50%', background:'var(--accent-dim)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'var(--accent)', flexShrink:0 }}>
                          {getBuyerName(o).charAt(0).toUpperCase()}
                        </div>
                        <span>{getBuyerName(o)}</span>
                        {o.buyerDeleted && <span className="badge badge-danger" style={{fontSize:9}}>Deleted</span>}
                      </div>
                    </td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <div style={{ width:28, height:28, borderRadius:'50%', background:'var(--success-bg)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'var(--success)', flexShrink:0 }}>
                          {getSellerName(o).charAt(0).toUpperCase()}
                        </div>
                        <span>{getSellerName(o)}</span>
                        {o.sellerDeleted && <span className="badge badge-danger" style={{fontSize:9}}>Deleted</span>}
                      </div>
                    </td>
                    <td>
                      <span>{getCropName(o)}</span>
                      {o.productDeleted && <span className="badge badge-warning" style={{fontSize:9,marginLeft:4}}>Removed</span>}
                    </td>
                    <td style={{ color:'var(--accent)', fontWeight:600 }}>
                      EGP {(o.totalPrice || 0).toLocaleString()}
                    </td>
                    <td>
                      <span className={`badge badge-${(o.status||'').toLowerCase()}`}>{o.status}</span>
                    </td>
                    <td style={{textAlign:"center"}}>
                      {o.deliveryReceivedConfirmed ? (
                        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                          <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#dcfce7",color:"#15803d",borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:700}}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:11,height:11}}><polyline points="20 6 9 17 4 12"/></svg>
                            Received
                          </span>
                          {o.deliveryConfirmedAt && (
                            <span style={{fontSize:10,color:"var(--text-4)"}}>
                              {new Date(o.deliveryConfirmedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#fef9c3",color:"#854d0e",borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:700}}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                          Pending
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize:12, color:'var(--text-3)' }}>{o.createdAt?.slice(0,10)}</td>
                    <td>
                      <DropdownMenu order={o} onDelete={handleDelete} />
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td colSpan={9} style={{ textAlign:'center', padding:40, color:'var(--text-3)' }}>No orders found</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
          {[...Array(pages)].map((_,i) => (
            <button key={i} className={`page-btn ${page===i+1?'active':''}`} onClick={() => setPage(i+1)}>{i+1}</button>
          ))}
          <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>›</button>
        </div>
      )}
    </div>
  );
}
