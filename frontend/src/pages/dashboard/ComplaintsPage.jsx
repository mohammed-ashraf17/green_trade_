import React, { useState, useEffect } from "react";
import { complaintAPI } from "../../services/api";
import { useLang } from "../../context/LanguageContext";

const AlertIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:20,height:20}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const PlusIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const ClockIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const ReplyIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>;
const TrashIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

const STATUS_BADGE = { open:"badge-warning", reviewed:"badge-info", resolved:"badge-success" };
const PAGE_SIZE = 20;

export default function ComplaintsPage() {
  const { isAr } = useLang();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [subject, setSubject]       = useState("");
  const [details, setDetails]       = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast]           = useState(null);
  const [expanded, setExpanded]     = useState(null);
  const [page, setPage]             = useState(1);

  const showMsg = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3500); };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await complaintAPI.getMine();
      setComplaints(data.date || data.data || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async () => {
    if (!subject.trim() || !details.trim()) return showMsg("Please fill in all fields", "error");
    setSubmitting(true);
    try {
      await complaintAPI.submit({ subject, details });
      showMsg("Complaint submitted. Admin will review it shortly.");
      setSubject(""); setDetails(""); setShowForm(false);
      load();
    } catch(e) { showMsg(e.response?.data?.message || "Failed to submit", "error"); }
    setSubmitting(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this complaint from your list? The admin will still be able to see it.")) return;
    try {
      await complaintAPI.remove(id);
      showMsg("Complaint removed from your list.");
      setExpanded(null);
      load();
    } catch(e) { showMsg(e.response?.data?.message || "Failed to remove", "error"); }
  };

  // Pagination
  const totalPages  = Math.max(1, Math.ceil(complaints.length / PAGE_SIZE));
  const paged       = complaints.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  return (
    <div className="fade-up" style={{maxWidth:720}}>
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,
          background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,
          boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header" style={{marginBottom:16}}>
        <div className="section-title" style={{display:"flex",alignItems:"center",gap:8}}>
          <AlertIcon /> {isAr ? "الشكاوى والدعم" : "Complaints & Support"}
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(v=>!v)}>
          <PlusIcon /> {isAr ? "شكوى جديدة" : "New Complaint"}
        </button>
      </div>

      {/* Submit Form */}
      {showForm && (
        <div className="card" style={{marginBottom:20,padding:20}}>
          <div style={{fontWeight:700,fontSize:15,marginBottom:14}}>{isAr ? "تقديم شكوى" : "Submit a Complaint"}</div>
          <div className="field">
            <label>{isAr ? "الموضوع" : "Subject"}</label>
            <input placeholder={isAr ? "موضوع الشكوى..." : "Brief subject..."} value={subject} onChange={e=>setSubject(e.target.value)} />
          </div>
          <div className="field">
            <label>{isAr ? "التفاصيل" : "Details"}</label>
            <textarea rows={4} placeholder={isAr ? "اشرح مشكلتك..." : "Describe your issue in detail..."} value={details} onChange={e=>setDetails(e.target.value)} style={{resize:"vertical"}} />
          </div>
          <div style={{display:"flex",gap:8}}>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? (isAr?"جاري الإرسال...":"Submitting...") : (isAr?"إرسال":"Submit")}
            </button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>{isAr?"إلغاء":"Cancel"}</button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div style={{textAlign:"center",padding:60}}><span className="spinner" style={{width:32,height:32,margin:"0 auto"}} /></div>
      ) : complaints.length === 0 ? (
        <div className="card" style={{textAlign:"center",padding:60,color:"var(--text-3)"}}>
          <div style={{opacity:.3,marginBottom:12}}><AlertIcon /></div>
          {isAr ? "لا توجد شكاوى بعد" : "No complaints submitted yet"}
        </div>
      ) : (
        <>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {paged.map(c => {
              const isOpen = expanded === c._id;
              return (
                <div key={c._id} className="card" style={{padding:0,overflow:"hidden"}}>
                  {/* Header row — click to expand */}
                  <div
                    style={{padding:"14px 18px",display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,cursor:"pointer"}}
                    onClick={() => setExpanded(isOpen ? null : c._id)}
                  >
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:14,marginBottom:4}}>{c.subject}</div>
                      <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
                        <span className={`badge ${STATUS_BADGE[c.status]||"badge-neutral"}`}>{c.status}</span>
                        <span style={{display:"flex",alignItems:"center",gap:4,fontSize:11,color:"var(--text-4)"}}>
                          <ClockIcon /> {new Date(c.createdAt).toLocaleDateString()}
                        </span>
                        {c.adminReply && (
                          <span style={{display:"flex",alignItems:"center",gap:4,fontSize:11,color:"var(--accent)",fontWeight:600}}>
                            <ReplyIcon /> Admin replied
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      {/* Delete button — stops propagation so it doesn't toggle expand */}
                      <button
                        title="Remove from my list"
                        onClick={e => { e.stopPropagation(); handleDelete(c._id); }}
                        style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.2)",borderRadius:6,
                          padding:"5px 8px",cursor:"pointer",color:"#ef4444",display:"flex",alignItems:"center",
                          transition:"background .15s"}}
                        onMouseEnter={e=>e.currentTarget.style.background="rgba(239,68,68,.2)"}
                        onMouseLeave={e=>e.currentTarget.style.background="rgba(239,68,68,.1)"}
                      >
                        <TrashIcon />
                      </button>
                      <span style={{fontSize:14,color:"var(--text-3)",transition:"transform .2s",transform:isOpen?"rotate(180deg)":""}}>▾</span>
                    </div>
                  </div>

                  {/* Expanded content */}
                  {isOpen && (
                    <div style={{borderTop:"1px solid var(--border)",padding:"14px 18px"}}>
                      <div style={{marginBottom:14}}>
                        <div style={{fontSize:11,fontWeight:700,color:"var(--text-4)",textTransform:"uppercase",marginBottom:6}}>Your Complaint</div>
                        <div style={{fontSize:13,color:"var(--text-2)",lineHeight:1.6,background:"var(--bg-2,var(--bg))",borderRadius:8,padding:"10px 14px",border:"1px solid var(--border)"}}>
                          {c.details}
                        </div>
                        <div style={{fontSize:11,color:"var(--text-4)",marginTop:4}}>{new Date(c.createdAt).toLocaleString()}</div>
                      </div>

                      {c.adminReply ? (
                        <div style={{background:"rgba(76,175,80,.07)",border:"1px solid rgba(76,175,80,.25)",borderRadius:10,padding:"12px 16px"}}>
                          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
                            <div style={{width:28,height:28,borderRadius:"50%",background:"var(--accent)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:"#fff",fontWeight:700}}>A</div>
                            <div>
                              <div style={{fontWeight:700,fontSize:13,color:"var(--accent)"}}>Admin Support</div>
                              {c.adminRepliedAt && <div style={{fontSize:11,color:"var(--text-4)"}}>{new Date(c.adminRepliedAt).toLocaleString()}</div>}
                            </div>
                          </div>
                          <div style={{fontSize:13,color:"var(--text-1)",lineHeight:1.6}}>{c.adminReply}</div>
                        </div>
                      ) : (
                        <div style={{background:"var(--bg-2,var(--bg))",border:"1px dashed var(--border)",borderRadius:8,padding:"12px 16px",textAlign:"center",fontSize:13,color:"var(--text-4)"}}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14,display:"inline-block",verticalAlign:"middle",marginRight:5}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>Awaiting admin response…
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination" style={{marginTop:16}}>
              <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
              {[...Array(totalPages)].map((_,i) => (
                <button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={() => setPage(i+1)}>{i+1}</button>
              ))}
              <button className="page-btn" disabled={page===totalPages} onClick={() => setPage(p=>p+1)}>›</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
