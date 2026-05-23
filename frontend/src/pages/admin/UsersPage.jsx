import React, { useState, useEffect, useCallback } from "react";
import { adminAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";

const SearchIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const ShieldIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
const TrashIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const UnlockIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>;
const UserIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const WarnIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;

function statusBadge(s) {
  const map = { active:"badge-success", suspended:"badge-danger", pending:"badge-warning", deleted:"badge-neutral" };
  return <span className={`badge ${map[s]||"badge-neutral"}`}>{s === "deleted" ? "Deleted" : s}</span>;
}

export default function UsersPage() {
  const { lang } = useLang();
  const T = TR[lang];
  const [users, setUsers]         = useState([]);
  const [total, setTotal]         = useState(0);
  const [pages, setPages]         = useState(1);
  const [page, setPage]           = useState(1);
  const [search, setSearch]       = useState("");
  const [role, setRole]           = useState("");
  const [status, setStatus]       = useState("");
  const [loading, setLoading]     = useState(false);
  const [selected, setSelected]   = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast]         = useState(null);
  // Review modal before block/delete
  const [reviewModal, setReviewModal] = useState(null); // { user, action: 'block'|'delete' }
  const [blockReason, setBlockReason] = useState("");

  const showToast = (msg, type="success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getUsers({ page, limit: 20, search, role, status });
      setUsers(data.date.users);
      setTotal(data.date.total);
      setPages(data.date.pages);
    } catch {}
    setLoading(false);
  }, [page, search, role, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, role, status]);

  const openReview = (u, action) => {
    setSelected(null);
    setBlockReason("");
    setReviewModal({ user: u, action });
  };

  const confirmAction = async () => {
    if (!reviewModal) return;
    setActionLoading(true);
    try {
      if (reviewModal.action === "block") {
        await adminAPI.setUserStatus(reviewModal.user._id, { status: "suspended", banReason: blockReason || "Suspended by admin" });
        setUsers(u => u.map(x => x._id === reviewModal.user._id ? { ...x, status: "suspended", banReason: blockReason } : x));
        showToast(lang === "ar" ? "تم تعليق الحساب" : "User suspended");
      } else {
        await adminAPI.deleteUser(reviewModal.user._id);
        // Mark as permanently deleted in table — do not restore
        setUsers(u => u.map(x => x._id === reviewModal.user._id ? { ...x, status: "deleted", isDeleted: true } : x));
        showToast(lang === "ar" ? "تم حذف المستخدم نهائياً" : "User permanently deleted");
      }
    } catch (e) {
      showToast(e.response?.data?.message || "Failed", "error");
    }
    setActionLoading(false);
    setReviewModal(null);
  };

  const activateUser = async (userId) => {
    setActionLoading(true);
    try {
      await adminAPI.setUserStatus(userId, { status: "active" });
      setUsers(u => u.map(x => x._id === userId ? { ...x, status: "active" } : x));
      showToast(lang === "ar" ? "تم تفعيل الحساب" : "User activated");
    } catch {}
    setActionLoading(false);
  };

  return (
    <div className="fade-up">
      {toast && (
        <div style={{ position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.3)" }}>
          {toast.msg}
        </div>
      )}

      <div className="section-header">
        <div className="section-title">{T.users} ({total})</div>
      </div>

      <div className="filter-bar">
        <div className="search-bar" style={{ flex:1, maxWidth:340 }}>
          <SearchIcon />
          <input placeholder={lang === "ar" ? "بحث بالاسم أو الإيميل…" : "Search by name or email…"} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={role} onChange={e => setRole(e.target.value)}>
          <option value="">{lang === "ar" ? "كل الأدوار" : "All Roles"}</option>
          <option value="farmer">{T.farmer}</option>
          <option value="trader">{T.trader}</option>
        </select>
        <select className="filter-select" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">{lang === "ar" ? "كل الحالات" : "All Status"}</option>
          <option value="active">{T.active}</option>
          <option value="suspended">{T.suspended}</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{ textAlign:"center",padding:40 }}><span className="spinner" style={{ width:28,height:28,margin:"0 auto" }} /></div>
          ) : (
            <table>
              <thead><tr>
                <th>{lang === "ar" ? "المستخدم" : "User"}</th>
                <th>{T.role}</th>
                <th>{T.email}</th>
                <th>{T.status}</th>
                <th>{T.joined}</th>
                <th>{T.actions}</th>
              </tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id} style={{ cursor:"pointer" }} onClick={() => setSelected(u)}>
                    <td>
                      <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                        <div className="avatar" style={{ width:32,height:32,fontSize:12 }}>
                          {u.profilePicture?.secure_url ? <img src={u.profilePicture.secure_url} alt={u.userName} /> : u.userName?.slice(0,2).toUpperCase()}
                        </div>
                        <div>
                          <span style={{ fontWeight:600,color:"var(--text-1)" }}>{u.userName}</span>
                          {u.isDeleted && <div style={{fontSize:10,color:"var(--text-4)"}}>Permanently deleted</div>}
                        </div>
                      </div>
                    </td>
                    <td><span className={`badge ${u.role==="farmer"?"badge-success":"badge-info"}`}>{u.role}</span></td>
                    <td style={{ color:"var(--text-3)" }}>{u.email}</td>
                    <td>{statusBadge(u.status)}</td>
                    <td style={{ color:"var(--text-3)" }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td onClick={e => e.stopPropagation()}>
                      {u.isDeleted ? (
                        <span style={{fontSize:11,color:"var(--text-4)",fontStyle:"italic"}}>No actions available</span>
                      ) : (
                        <div style={{ display:"flex",gap:6 }}>
                          {u.status === "active" ? (
                            <button className="btn btn-sm btn-danger" title={T.blockUser} onClick={() => openReview(u, "block")} disabled={actionLoading}>
                              <span style={{ width:14,height:14,display:"inline-block",verticalAlign:"middle" }}><ShieldIcon /></span>
                            </button>
                          ) : (
                            <button className="btn btn-sm btn-outline" title={T.unblockUser} onClick={() => activateUser(u._id)} disabled={actionLoading}>
                              <span style={{ width:14,height:14,display:"inline-block",verticalAlign:"middle" }}><UnlockIcon /></span>
                            </button>
                          )}
                          <button className="btn btn-sm btn-danger" title={T.deleteUser} onClick={() => openReview(u, "delete")} disabled={actionLoading}>
                            <span style={{ width:14,height:14,display:"inline-block",verticalAlign:"middle" }}><TrashIcon /></span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {!loading && users.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign:"center",padding:32,color:"var(--text-3)" }}>{T.noUsers}</td></tr>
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

      {/* User detail modal */}
      {selected && !reviewModal && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:480 }}>
            <div className="modal-header">
              <div className="modal-title">{T.userInfo}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>×</button>
            </div>
            <div style={{ display:"flex",alignItems:"center",gap:16,marginBottom:20 }}>
              <div className="avatar" style={{ width:56,height:56,fontSize:20 }}>
                {selected.profilePicture?.secure_url ? <img src={selected.profilePicture.secure_url} alt={selected.userName} /> : selected.userName?.slice(0,2).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight:800,fontSize:17 }}>{selected.userName}</div>
                <div style={{ color:"var(--text-3)",fontSize:13 }}>{selected.email}</div>
              </div>
            </div>
            {[
              [T.role, selected.role],
              [T.status, selected.status],
              [lang==="ar"?"الهاتف":"Phone", selected.phone || "—"],
              [lang==="ar"?"المدينة":"City", selected.address?.city || "—"],
              [lang==="ar"?"المحافظة":"Governorate", selected.address?.governorate || "—"],
              [T.joined, new Date(selected.createdAt).toLocaleString()],
              ...(selected.banReason ? [[lang==="ar"?"سبب الحظر":"Ban Reason", selected.banReason]] : []),
            ].map(([k,v]) => (
              <div key={k} style={{ display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)",fontSize:14 }}>
                <span style={{ color:"var(--text-3)" }}>{k}</span>
                <span style={{ fontWeight:600,maxWidth:"60%",textAlign:"right" }}>{v}</span>
              </div>
            ))}
            <div style={{ display:"flex",gap:10,marginTop:16 }}>
              {selected.status === "active" ? (
                <button className="btn btn-danger" style={{ flex:1 }} onClick={() => openReview(selected, "block")}>{T.blockUser}</button>
              ) : (
                <button className="btn btn-outline" style={{ flex:1 }} onClick={() => { activateUser(selected._id); setSelected(null); }}>{T.unblockUser}</button>
              )}
              <button className="btn btn-danger" style={{ flex:1 }} onClick={() => openReview(selected, "delete")}>{T.deleteUser}</button>
            </div>
          </div>
        </div>
      )}

      {/* Review/Confirmation modal */}
      {reviewModal && (
        <div className="modal-overlay" onClick={() => setReviewModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:460 }}>
            <div className="modal-header">
              <div className="modal-title" style={{ display:"flex",alignItems:"center",gap:8 }}>
                <span style={{ color:"var(--warning)",width:20,height:20 }}><WarnIcon /></span>
                {T.reviewBeforeAction}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setReviewModal(null)}>×</button>
            </div>

            {/* User summary */}
            <div style={{ display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:"1px solid var(--border)",marginBottom:16 }}>
              <div className="avatar" style={{ width:44,height:44,fontSize:16 }}>
                {reviewModal.user.profilePicture?.secure_url ? <img src={reviewModal.user.profilePicture.secure_url} alt="" /> : reviewModal.user.userName?.slice(0,2).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight:700 }}>{reviewModal.user.userName}</div>
                <div style={{ fontSize:12,color:"var(--text-3)" }}>{reviewModal.user.email} · {reviewModal.user.role}</div>
              </div>
            </div>

            {reviewModal.action === "block" ? (
              <>
                <p style={{ color:"var(--text-2)",fontSize:14,marginBottom:14 }}>
                  {lang === "ar" ? "سيتم تعليق هذا الحساب وسيظهر للمستخدم رسالة توقيف عند تسجيل الدخول." : "This account will be suspended. The user will see a block message when signing in."}
                </p>
                <div className="field">
                  <label>{T.blockReason}</label>
                  <textarea value={blockReason} onChange={e => setBlockReason(e.target.value)}
                    placeholder={lang==="ar"?"سبب الحظر (اختياري)…":"Reason for blocking (optional)…"} rows={3}
                    style={{ width:"100%",background:"var(--bg-input)",border:"1px solid var(--border)",borderRadius:8,padding:10,color:"var(--text-1)",resize:"vertical" }} />
                </div>
                <div style={{ display:"flex",gap:10,marginTop:16 }}>
                  <button className="btn btn-ghost" style={{ flex:1 }} onClick={() => setReviewModal(null)}>{T.cancel}</button>
                  <button className="btn btn-danger" style={{ flex:1 }} disabled={actionLoading} onClick={confirmAction}>
                    {actionLoading ? (lang==="ar"?"جارٍ التنفيذ…":"Processing…") : T.blockUser}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p style={{ color:"var(--danger)",fontSize:14,marginBottom:16 }}>
                  {lang === "ar" ? "سيتم حذف هذا الحساب نهائياً. هذا الإجراء لا يمكن التراجع عنه." : "This account will be permanently deleted. This action cannot be undone."}
                </p>
                <div style={{ display:"flex",gap:10 }}>
                  <button className="btn btn-ghost" style={{ flex:1 }} onClick={() => setReviewModal(null)}>{T.cancel}</button>
                  <button className="btn btn-danger" style={{ flex:1 }} disabled={actionLoading} onClick={confirmAction}>
                    {actionLoading ? (lang==="ar"?"جارٍ الحذف…":"Deleting…") : T.deleteUser}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
