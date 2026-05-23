import React, { useState, useEffect, useCallback } from "react";
import { adminAPI } from "../../services/api";

const TrashIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:15,height:15}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState({});
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getPayments({ page, limit: 20, status, method });
      setPayments(data.date.payments);
      setStats(data.date.stats || {});
      setTotal(data.date.total);
      setPages(data.date.pages);
    } catch {}
    setLoading(false);
  }, [page, status, method]);

  useEffect(() => { load(); }, [load]);

  const deletePayment = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this payment record? This cannot be undone.")) return;
    setActionLoading(true);
    try {
      await adminAPI.deletePayment(id);
      setPayments(p => p.filter(x => x._id !== id));
      setTotal(t => t - 1);
      if (selected?._id === id) setSelected(null);
    } catch {}
    setActionLoading(false);
  };

  const STAT_ITEMS = [
    { label: "Total Revenue", value: `EGP ${(stats.revenue||0).toLocaleString()}`, color: "#4caf50" },
    { label: "Admin Earnings", value: `EGP ${(stats.adminEarnings||0).toLocaleString()}`, color: "#ff9800" },
    { label: "Pending", value: stats.pending || 0, color: "#42a5f5" },
  ];

  return (
    <div className="fade-up">
      <div className="section-header"><div className="section-title">Payments ({total})</div></div>

      {/* Mini stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:16}}>
        {STAT_ITEMS.map(s => (
          <div key={s.label} className="card" style={{borderLeft:`3px solid ${s.color}`,padding:"14px 18px"}}>
            <div style={{fontSize:11,color:"var(--text-3)",marginBottom:4}}>{s.label}</div>
            <div style={{fontSize:20,fontWeight:900,color:s.color}}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="filter-bar">
        <select className="filter-select" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          {["pending","completed","failed","refunded"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={method} onChange={e => { setMethod(e.target.value); setPage(1); }}>
          <option value="">All Methods</option>
          <option value="cash">Cash</option>
          <option value="visa">Visa</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{textAlign:"center",padding:40}}><span className="spinner" style={{width:28,height:28,margin:"0 auto"}} /></div>
          ) : (
            <table>
              <thead><tr>
                <th>Payer</th><th>Amount</th><th>Admin Fee</th><th>Net</th><th>Method</th><th>Status</th><th>Date</th><th></th>
              </tr></thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p._id} onClick={() => setSelected(p)}>
                    <td style={{fontWeight:600}}>{p.payer?.userName}</td>
                    <td style={{color:"var(--accent)",fontWeight:700}}>EGP {p.amount?.toLocaleString()}</td>
                    <td style={{color:"var(--warning)"}}>{p.adminFee ? `EGP ${p.adminFee}` : "—"}</td>
                    <td style={{color:"var(--success)"}}>{p.netAmount ? `EGP ${p.netAmount}` : "—"}</td>
                    <td><span className={`badge ${p.method==="visa"?"badge-info":"badge-neutral"}`}>{p.method}</span></td>
                    <td><span className={`badge ${p.status==="completed"?"badge-success":p.status==="pending"?"badge-warning":"badge-danger"}`}>{p.status}</span></td>
                    <td style={{color:"var(--text-3)",fontSize:12}}>{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn btn-sm btn-danger" onClick={e => deletePayment(p._id, e)} disabled={actionLoading} title="Delete payment">
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
                {!loading && payments.length === 0 && (
                  <tr><td colSpan={8} style={{textAlign:"center",padding:32,color:"var(--text-3)"}}>No payments found</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
        {pages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
            {[...Array(pages)].map((_,i) => <button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={() => setPage(i+1)}>{i+1}</button>)}
            <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>›</button>
          </div>
        )}
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Payment Details</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>×</button>
            </div>
            {[
              ["Payment ID", selected._id],
              ["Payer", `${selected.payer?.userName} (${selected.payer?.email})`],
              ["Amount", `EGP ${selected.amount?.toLocaleString()}`],
              ["Admin Fee (Commission)", `EGP ${selected.adminFee || 0}`],
              ["Net to Farmer", `EGP ${selected.netAmount || 0}`],
              ["Method", selected.method],
              ["Status", selected.status],
              ["Transaction ID", selected.transactionId || "—"],
              ["Created", new Date(selected.createdAt).toLocaleString()],
              ["Completed", selected.completedAt ? new Date(selected.completedAt).toLocaleString() : "—"],
            ].map(([k,v]) => (
              <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)",fontSize:14}}>
                <span style={{color:"var(--text-3)"}}>{k}</span>
                <span style={{fontWeight:600,maxWidth:"55%",textAlign:"right",wordBreak:"break-all"}}>{v}</span>
              </div>
            ))}
            <div style={{marginTop:16}}>
              <button className="btn btn-danger" style={{width:"100%"}} onClick={e => deletePayment(selected._id, e)} disabled={actionLoading}>
                Delete This Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
