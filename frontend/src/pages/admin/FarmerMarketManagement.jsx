import React, { useState, useEffect, useCallback } from "react";
import { adminAPI } from "../../services/api";

const TrashIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const SearchIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;

const STATUS_COLORS = { available:"badge-success", sold_out:"badge-warning", hidden:"badge-neutral", rejected:"badge-danger" };

export default function FarmerMarketManagement() {
  const [crops, setCrops] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getCrops({ page, limit: 20, search, status });
      setCrops(data.date.crops);
      setTotal(data.date.total);
      setPages(data.date.pages);
    } catch {}
    setLoading(false);
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, status]);

  const updateStatus = async (id, newStatus) => {
    setActionLoading(true);
    try {
      await adminAPI.setCropStatus(id, { status: newStatus });
      setCrops(c => c.map(x => x._id === id ? { ...x, status: newStatus } : x));
      if (selected?._id === id) setSelected(s => ({ ...s, status: newStatus }));
    } catch {}
    setActionLoading(false);
  };

  const deleteCrop = async (id, e) => {
    e?.stopPropagation();
    if (!window.confirm("Delete this crop listing? This cannot be undone.")) return;
    setActionLoading(true);
    try {
      await adminAPI.deleteCrop(id);
      setCrops(c => c.filter(x => x._id !== id));
      setTotal(t => t - 1);
      if (selected?._id === id) setSelected(null);
    } catch {}
    setActionLoading(false);
  };

  return (
    <div className="fade-up">
      <div className="section-header">
        <div className="section-title">Farmer Marketplace ({total})</div>
      </div>

      <div className="filter-bar">
        <div className="search-bar" style={{flex:1,maxWidth:320}}>
          <SearchIcon />
          <input placeholder="Search crops…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          {["available","sold_out","hidden","rejected"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{textAlign:"center",padding:40}}><span className="spinner" style={{width:28,height:28,margin:"0 auto"}} /></div>
          ) : (
            <table>
              <thead><tr>
                <th>Crop</th><th>Farmer</th><th>Price/Unit</th><th>Quantity</th><th>Governorate</th>
                <th>Upload Date</th><th>Last Updated</th><th>Reviews</th><th>Status</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {crops.map(c => (
                  <tr key={c._id} onClick={() => setSelected(c)} style={{cursor:"pointer"}}>
                    <td style={{fontWeight:600}}>{c.name}</td>
                    <td style={{color:"var(--text-3)"}}>{c.farmer?.userName}</td>
                    <td style={{color:"var(--accent)",fontWeight:700}}>EGP {c.pricePerUnit}/{c.unit}</td>
                    <td>{c.quantity} {c.unit}</td>
                    <td style={{color:"var(--text-3)"}}>{c.governorate || "—"}</td>
                    <td style={{color:"var(--text-3)",fontSize:12}}>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td style={{color:"var(--text-3)",fontSize:12}}>{c.updatedAt && c.updatedAt !== c.createdAt ? new Date(c.updatedAt).toLocaleDateString() : "—"}</td>
                    <td style={{fontSize:12}}>
                      {c.reviewCount > 0
                        ? <span style={{color:"#f59e0b",fontWeight:600,display:"inline-flex",alignItems:"center",gap:3}}><svg viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1" style={{width:13,height:13}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>{(c.averageRating||0).toFixed(1)} ({c.reviewCount})</span>
                        : <span style={{color:"var(--text-4)"}}>—</span>}
                    </td>
                    <td><span className={`badge ${STATUS_COLORS[c.status]||"badge-neutral"}`}>{c.status}</span></td>
                    <td onClick={e => e.stopPropagation()}>
                      <div style={{display:"flex",gap:6}}>
                        {c.status !== "hidden" && (
                          <button className="btn btn-sm btn-outline" onClick={() => updateStatus(c._id, "hidden")} disabled={actionLoading}>Hide</button>
                        )}
                        {c.status === "hidden" && (
                          <button className="btn btn-sm btn-outline" onClick={() => updateStatus(c._id, "available")} disabled={actionLoading}>Show</button>
                        )}
                        <button className="btn btn-sm btn-danger" onClick={e => deleteCrop(c._id, e)} disabled={actionLoading} title="Delete">
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && crops.length === 0 && (
                  <tr><td colSpan={8} style={{textAlign:"center",padding:32,color:"var(--text-3)"}}>No crops found</td></tr>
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
              <div className="modal-title">Crop Details</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>×</button>
            </div>
            {selected.images?.[0]?.secure_url && (
              <img src={selected.images[0].secure_url} alt={selected.name} style={{width:"100%",height:180,objectFit:"cover",borderRadius:8,marginBottom:12}} />
            )}
            {[
              ["Name", selected.name],
              ["Farmer", `${selected.farmer?.userName} (${selected.farmer?.email})`],
              ["Price", `EGP ${selected.pricePerUnit}/${selected.unit}`],
              ["Quantity", `${selected.quantity} ${selected.unit}`],
              ["Governorate", selected.governorate || "—"],
              ["Status", selected.status],
              ["Description", selected.description || "—"],
              ["Harvest Date", selected.harvestDate ? new Date(selected.harvestDate).toLocaleDateString() : "—"],
              ["Listed On", new Date(selected.createdAt).toLocaleString()],
            ].map(([k,v]) => (
              <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)",fontSize:14}}>
                <span style={{color:"var(--text-3)"}}>{k}</span>
                <span style={{fontWeight:600,maxWidth:"60%",textAlign:"right",wordBreak:"break-word"}}>{v}</span>
              </div>
            ))}
            <div style={{display:"flex",gap:10,marginTop:16}}>
              {selected.status !== "hidden"
                ? <button className="btn btn-outline" style={{flex:1}} onClick={() => updateStatus(selected._id, "hidden")} disabled={actionLoading}>Hide Listing</button>
                : <button className="btn btn-outline" style={{flex:1}} onClick={() => updateStatus(selected._id, "available")} disabled={actionLoading}>Make Available</button>
              }
              <button className="btn btn-danger" style={{flex:1}} onClick={e => deleteCrop(selected._id, e)} disabled={actionLoading}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
