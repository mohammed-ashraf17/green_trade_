import React, { useState, useEffect, useCallback } from 'react';
import { adminAPI } from '../../services/api';

/* ── Icons ─────────────────────────────────────────────── */
const Ic = {
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
  trash:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  visa:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  cash:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  search:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16,flexShrink:0}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  calendar:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16,flexShrink:0}}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  revenue: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  fee:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  pending: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  user:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  deleted: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>,
};

/* ── Payer Cell: shows live or snapshot name ─────────── */
function PayerCell({ payment }) {
  const isDeleted  = payment.payerDeleted || (!payment.payer && payment.payerNameSnapshot);
  const name       = payment.payer?.userName || payment.payerNameSnapshot || "—";
  const email      = payment.payer?.email    || payment.payerEmailSnapshot || "";
  const initials   = name.charAt(0).toUpperCase();

  return (
    <div style={{display:"flex",alignItems:"center",gap:8}}>
      <div style={{
        width:30,height:30,borderRadius:"50%",
        background: isDeleted ? "rgba(239,68,68,.12)" : "var(--accent-dim,rgba(76,175,80,.12))",
        display:"flex",alignItems:"center",justifyContent:"center",
        fontSize:12,fontWeight:700,
        color: isDeleted ? "#ef4444" : "var(--accent)",
        flexShrink:0,
      }}>
        {initials}
      </div>
      <div>
        <div style={{fontWeight:600,fontSize:13,display:"flex",alignItems:"center",gap:5}}>
          {name}
          {isDeleted && (
            <span style={{
              display:"inline-flex",alignItems:"center",gap:3,
              fontSize:10,color:"#ef4444",fontWeight:500,
              background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.2)",
              borderRadius:4,padding:"1px 5px",
            }}>
              <span style={{display:"inline-flex"}}>{Ic.deleted}</span> deleted
            </span>
          )}
        </div>
        {email && <div style={{fontSize:11,color:"var(--text-4)",marginTop:1}}>{email}</div>}
      </div>
    </div>
  );
}

/* ── Method Badge ────────────────────────────────────── */
function MethodBadge({ method }) {
  const isVisa = method === "visa";
  return (
    <div style={{display:"flex",alignItems:"center",gap:5,fontSize:12}}>
      <span style={{display:"inline-flex",color: isVisa ? "#42a5f5" : "#4caf50"}}>
        {isVisa ? Ic.visa : Ic.cash}
      </span>
      <span style={{textTransform:"capitalize",fontWeight:500}}>{method || "—"}</span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════ */
export default function PaymentsManagement() {
  const [payments, setPayments]     = useState([]);
  const [stats, setStats]           = useState({ revenue:0, adminEarnings:0, pending:0 });
  const [page, setPage]             = useState(1);
  const [pages, setPages]           = useState(1);
  const [total, setTotal]           = useState(0);
  const [statusFilter, setStatus]   = useState("all");
  const [methodFilter, setMethod]   = useState("all");
  const [search, setSearch]         = useState("");
  const [dateSearch, setDateSearch] = useState("");
  const [loading, setLoading]       = useState(true);
  const [toast, setToast]           = useState(null);

  const showToast = (msg, type="success") => {
    setToast({msg,type}); setTimeout(()=>setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getPayments({
        page, limit:20,
        status: statusFilter !== "all" ? statusFilter : undefined,
        method: methodFilter !== "all" ? methodFilter : undefined,
        search: search.trim() || undefined,
      });
      const d = data?.date || data?.data || {};
      setPayments(d.payments || []);
      setPages(d.pages || 1);
      setTotal(d.total || 0);
      if (d.stats) setStats(d.stats);
    } catch {}
    setLoading(false);
  }, [page, statusFilter, methodFilter, search]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this payment record permanently?")) return;
    try {
      await adminAPI.deletePayment(id);
      setPayments(ps => ps.filter(p => p._id !== id));
      showToast("Payment deleted");
    } catch { showToast("Failed to delete", "error"); }
  };

  /* Client-side date filter (date is only for display filtering) */
  const filtered = dateSearch
    ? payments.filter(p => (p.createdAt || "").slice(0,10) === dateSearch)
    : payments;

  const statusBadgeClass = {
    completed: "badge-success",
    pending:   "badge-warning",
    refunded:  "badge-danger",
    failed:    "badge-neutral",
  };

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",
          borderRadius:10,background:toast.type==="error"?"var(--danger)":"var(--success)",
          color:"#fff",fontWeight:600,boxShadow:"var(--shadow-lg)"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header">
        <div className="section-title">Payments ({total})</div>
      </div>

      {/* ── Stats ── */}
      <div className="stats-grid" style={{gridTemplateColumns:"repeat(3,1fr)",marginBottom:20}}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value" style={{fontSize:20}}>EGP {(stats.revenue||0).toLocaleString()}</div>
          </div>
          <div className="stat-icon green">{Ic.revenue}</div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Admin Earnings</div>
            <div className="stat-value" style={{fontSize:20}}>EGP {(stats.adminEarnings||0).toLocaleString()}</div>
          </div>
          <div className="stat-icon blue">{Ic.fee}</div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Pending</div>
            <div className="stat-value" style={{fontSize:20}}>{stats.pending||0}</div>
          </div>
          <div className="stat-icon orange">{Ic.pending}</div>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="filter-bar" style={{marginBottom:20,flexWrap:"wrap",gap:10}}>
        {/* Search by name */}
        <div className="search-bar" style={{flex:1,minWidth:200,maxWidth:280}}>
          {Ic.search}
          <input
            placeholder="Search by payer name..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        {/* Date filter */}
        <div className="search-bar" style={{flex:1,minWidth:160,maxWidth:220}}>
          {Ic.calendar}
          <input
            type="date"
            value={dateSearch}
            onChange={e => setDateSearch(e.target.value)}
            style={{colorScheme:"light dark"}}
          />
        </div>

        {/* Status filter */}
        <select className="filter-select" value={statusFilter}
          onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="all">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>

        {/* Method filter */}
        <select className="filter-select" value={methodFilter}
          onChange={e => { setMethod(e.target.value); setPage(1); }}>
          <option value="all">All Methods</option>
          <option value="cash">Cash</option>
          <option value="visa">Visa</option>
          <option value="bank_transfer">Bank Transfer</option>
        </select>

        <button className="btn btn-sm btn-outline" onClick={load}
          style={{display:"flex",alignItems:"center",gap:6}}>
          {Ic.refresh} Refresh
        </button>
      </div>

      {/* ── Table ── */}
      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{textAlign:"center",padding:48}}>
              <span className="spinner" style={{width:28,height:28,margin:"0 auto"}} />
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Payer</th>
                  <th>Amount</th>
                  <th>Admin Fee</th>
                  <th>Net</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th style={{textAlign:"center"}}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p._id}>
                    <td><PayerCell payment={p} /></td>
                    <td style={{color:"var(--accent)",fontWeight:700}}>
                      EGP {(p.amount||0).toLocaleString()}
                    </td>
                    <td style={{color:"#ff9800",fontSize:13}}>
                      EGP {(p.adminFee||0).toLocaleString()}
                    </td>
                    <td style={{fontSize:13,color:"var(--text-2)"}}>
                      EGP {(p.netAmount || (p.amount - (p.adminFee||0)) || 0).toLocaleString()}
                    </td>
                    <td><MethodBadge method={p.method} /></td>
                    <td>
                      <span className={`badge ${statusBadgeClass[p.status]||"badge-neutral"}`}>
                        {p.status}
                      </span>
                    </td>
                    <td style={{fontSize:12,color:"var(--text-3)"}}>
                      {p.createdAt?.slice(0,10)}
                    </td>
                    <td style={{textAlign:"center"}}>
                      <button
                        onClick={() => handleDelete(p._id)}
                        title="Delete payment"
                        style={{
                          background:"none",border:"1px solid #ef4444",borderRadius:6,
                          padding:"5px 8px",cursor:"pointer",color:"#ef4444",
                          display:"inline-flex",alignItems:"center",justifyContent:"center",
                          transition:"background .15s",
                        }}
                        onMouseEnter={e => e.currentTarget.style.background="rgba(239,68,68,.08)"}
                        onMouseLeave={e => e.currentTarget.style.background="none"}
                      >
                        {Ic.trash}
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{textAlign:"center",padding:48,color:"var(--text-3)"}}>
                      No payments found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Pagination ── */}
      {pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>&#8249;</button>
          {[...Array(pages)].map((_,i) => (
            <button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={() => setPage(i+1)}>
              {i+1}
            </button>
          ))}
          <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>&#8250;</button>
        </div>
      )}
    </div>
  );
}
