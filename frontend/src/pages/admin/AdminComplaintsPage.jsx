import React, { useState, useEffect, useCallback } from "react";
import { complaintAPI } from "../../services/api";

const SearchIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;

const STATUS_COLORS = { open:"badge-warning", reviewed:"badge-info", resolved:"badge-success" };

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyStatus, setReplyStatus] = useState("");
  const [replySending, setReplySending] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type="success") => {
    setToast({msg,type});
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await complaintAPI.getAll({ page, limit: 20, search, role });
      const d = data.date || data.data || {};
      setComplaints(d.complaints || []);
      setTotal(d.total || 0);
      setPages(d.pages || 1);
    } catch {}
    setLoading(false);
  }, [page, search, role]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, role]);

  const handleStatusChange = async (id, status) => {
    try {
      await complaintAPI.setStatus(id, { status });
      setComplaints(cs => cs.map(c => c._id === id ? {...c, status} : c));
      if (selected?._id === id) setSelected(s => ({...s, status}));
      showToast("Status updated");
    } catch(e) { showToast(e.response?.data?.message || "Failed", "error"); }
  };

  const sendReply = async () => {
    if (!replyText.trim() || !selected) return;
    setReplySending(true);
    try {
      // Use custom reply endpoint
      const resp = await fetch(`${process.env.REACT_APP_API_URL || "http://localhost:3000"}/complaints/${selected._id}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "auth": `${localStorage.getItem("gt_prefix") || "User"} ${localStorage.getItem("gt_token")}`,
        },
        body: JSON.stringify({ message: replyText.trim(), status: replyStatus || undefined }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.message || "Failed");
      const updated = data.date || data.data;
      setComplaints(cs => cs.map(c => c._id === selected._id ? updated : c));
      setSelected(updated);
      setReplyText("");
      setReplyStatus("");
      showToast("Reply sent successfully!");
    } catch(e) { showToast(e.message || "Failed to send reply", "error"); }
    setReplySending(false);
  };

  return (
    <div className="fade-up">
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header" style={{marginBottom:16}}>
        <div className="section-title">Complaints ({total})</div>
      </div>

      {/* Search & Filter — consistent with other platform tables */}
      <div className="filter-bar" style={{marginBottom:16}}>
        <div className="search-bar" style={{flex:1,maxWidth:340}}>
          <SearchIcon />
          <input
            placeholder="Search by name or subject…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={role} onChange={e => setRole(e.target.value)}>
          <option value="">All Roles</option>
          <option value="farmer">Farmer</option>
          <option value="trader">Trader</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading
            ? <div style={{textAlign:"center",padding:40}}><span className="spinner" style={{width:28,height:28,margin:"0 auto"}} /></div>
            : <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Admin Reply</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map(c => (
                    <tr key={c._id} onClick={() => { setSelected(c); setReplyText(c.adminReply||""); setReplyStatus(c.status); }} style={{cursor:"pointer"}}>
                      <td style={{fontWeight:600}}>{c.userName}</td>
                      <td><span className={`badge ${c.userRole==="farmer"?"badge-success":"badge-info"}`}>{c.userRole}</span></td>
                      <td style={{maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.subject}</td>
                      <td><span className={`badge ${STATUS_COLORS[c.status]||"badge-neutral"}`}>{c.status}</span></td>
                      <td style={{fontSize:12,color:"var(--text-3)",maxWidth:180,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                        {c.adminReply ? (
                          <span style={{color:"var(--accent)",display:"inline-flex",alignItems:"center",gap:4}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:12,height:12}}><polyline points="20 6 9 17 4 12"/></svg>Replied</span>
                        ) : <span style={{color:"var(--text-4)"}}>—</span>}
                      </td>
                      <td style={{color:"var(--text-3)",fontSize:12}}>{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td onClick={e=>e.stopPropagation()}>
                        <select
                          className="filter-select"
                          style={{fontSize:12,padding:"3px 8px"}}
                          value={c.status}
                          onChange={e => handleStatusChange(c._id, e.target.value)}
                        >
                          <option value="open">Open</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {complaints.length === 0 && (
                    <tr><td colSpan={7} style={{textAlign:"center",padding:32,color:"var(--text-3)"}}>No complaints found</td></tr>
                  )}
                </tbody>
              </table>
          }
        </div>
        {pages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
            {[...Array(Math.min(pages,7))].map((_,i) => <button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={() => setPage(i+1)}>{i+1}</button>)}
            <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>›</button>
          </div>
        )}
      </div>

      {/* Complaint Detail + Reply Modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:520}}>
            <div className="modal-header">
              <div className="modal-title">Complaint Detail</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>×</button>
            </div>

            {/* Complaint info */}
            <div style={{marginBottom:16}}>
              <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}>
                <span style={{fontWeight:700,fontSize:15}}>{selected.userName}</span>
                <span className={`badge ${selected.userRole==="farmer"?"badge-success":"badge-info"}`}>{selected.userRole}</span>
                <span className={`badge ${STATUS_COLORS[selected.status]||"badge-neutral"}`}>{selected.status}</span>
              </div>
              <div style={{fontWeight:600,fontSize:14,marginBottom:6}}>{selected.subject}</div>
              <div style={{fontSize:13,color:"var(--text-2)",background:"var(--bg-2)",borderRadius:8,padding:"10px 14px",border:"1px solid var(--border)"}}>
                {selected.details}
              </div>
              <div style={{fontSize:11,color:"var(--text-4)",marginTop:6}}>{new Date(selected.createdAt).toLocaleString()}</div>
            </div>

            {/* Previous admin reply */}
            {selected.adminReply && (
              <div style={{background:"rgba(76,175,80,.08)",border:"1px solid rgba(76,175,80,.25)",borderRadius:8,padding:"10px 14px",marginBottom:16}}>
                <div style={{fontSize:12,color:"var(--accent)",fontWeight:700,marginBottom:4}}>Previous Reply</div>
                <div style={{fontSize:13,color:"var(--text-1)"}}>{selected.adminReply}</div>
                {selected.adminRepliedAt && (
                  <div style={{fontSize:11,color:"var(--text-4)",marginTop:4}}>{new Date(selected.adminRepliedAt).toLocaleString()}</div>
                )}
              </div>
            )}

            {/* Reply form */}
            <div className="field">
              <label style={{fontWeight:600}}>Send Reply to User</label>
              <textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Type your reply message…"
                rows={3}
                style={{width:"100%",background:"var(--bg-2)",border:"1px solid var(--border)",borderRadius:8,padding:"10px 12px",color:"var(--text-1)",resize:"vertical",fontSize:14}}
              />
            </div>

            <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:14}}>
              <div style={{fontSize:13,color:"var(--text-3)"}}>Update Status:</div>
              <select
                className="filter-select"
                style={{flex:1}}
                value={replyStatus}
                onChange={e => setReplyStatus(e.target.value)}
              >
                <option value="">Keep current ({selected.status})</option>
                <option value="open">Open</option>
                <option value="reviewed">Reviewed</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <div style={{display:"flex",gap:10}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={() => setSelected(null)}>Close</button>
              <button
                className="btn btn-primary"
                style={{flex:1}}
                disabled={replySending || !replyText.trim()}
                onClick={sendReply}
              >
                {replySending ? "Sending…" : "Send Reply"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
