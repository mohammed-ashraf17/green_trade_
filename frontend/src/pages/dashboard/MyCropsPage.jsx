import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { farmerCropAPI, adminMarketAPI, reviewAPI, chatAPI } from "../../services/api";

const EGYPT_GOVERNORATES = [
  "Cairo","Alexandria","Giza","Qalyubia","Port Said","Suez","Dakahlia","Sharqia","Kafr El Sheikh",
  "Gharbia","Menoufia","Beheira","Ismailia","Damietta","Fayoum","Beni Suef","Minya","Asyut",
  "Sohag","Qena","Luxor","Aswan","Red Sea","New Valley","Matrouh","North Sinai","South Sinai"
];

const Ic = {
  plus:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  edit:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  trash:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  star:   <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" style={{color:"#f59e0b"}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  crops:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  warn:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  pin:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  close:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  msgChat:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
};

function StarRating({ value = 0, count = 0 }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:4,fontSize:13}}>
      {[1,2,3,4,5].map(n => (
        <span key={n} style={{width:12,height:12,display:"inline-flex",color:n<=Math.round(value)?"#f59e0b":"var(--border)"}}>
          {Ic.star}
        </span>
      ))}
      <span style={{color:"var(--text-3)",fontSize:12}}>{value > 0 ? value.toFixed(1) : "No ratings"} {count > 0 ? `(${count})` : ""}</span>
    </div>
  );
}

function CropDetailModal({ crop, onClose, onEdit, onDelete, nav }) {
  const [reviews, setReviews] = useState([]);
  const [revLoading, setRevLoading] = useState(true);

  useEffect(() => {
    reviewAPI.getByCrop(crop._id, { limit: 50 })
      .then(r => { const d = r.data?.data || r.data?.date || {}; setReviews(d.reviews || []); })
      .catch(() => {})
      .finally(() => setRevLoading(false));
  }, [crop._id]);

  const startChat = async (reviewerId) => {
    try { await chatAPI.start({ receiverId: reviewerId }); nav("/dashboard/chat"); }
    catch(e) { alert(e.response?.data?.message || "Failed to open chat"); }
  };

  const ratedReviews = reviews.filter(r => r.productRating || r.rating);

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9000,padding:20,overflowY:"auto"}}>
      <div style={{background:"var(--bg-card,var(--bg))",borderRadius:18,width:560,maxWidth:"100%",padding:28,position:"relative",maxHeight:"88vh",overflowY:"auto",border:"1px solid var(--border)"}}>
        <button onClick={onClose} style={{position:"absolute",top:14,right:14,background:"none",border:"none",cursor:"pointer",color:"var(--text-3)",display:"flex",width:28,height:28,alignItems:"center",justifyContent:"center",borderRadius:"50%"}}>
          <span style={{width:16,height:16}}>{Ic.close}</span>
        </button>
        {crop.images?.[0]?.secure_url && (
          <img src={crop.images[0].secure_url} alt={crop.name} style={{width:"100%",height:190,objectFit:"cover",borderRadius:12,marginBottom:16}} />
        )}
        <h3 style={{margin:"0 0 6px",fontSize:20,fontWeight:800}}>{crop.name}</h3>
        <span className={`badge ${crop.status==="available"?"badge-success":crop.status==="rejected"?"badge-danger":"badge-neutral"}`} style={{marginBottom:14,display:"inline-block"}}>
          {crop.status?.replace("_"," ")}
        </span>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,background:"var(--bg-input)",borderRadius:12,padding:14,marginBottom:14}}>
          {[
            ["Quantity",    `${crop.quantity} ${crop.unit}`],
            ["Price",       `${crop.pricePerUnit} EGP/${crop.unit}`],
            ["Governorate", crop.governorate || "—"],
            ["Total Orders",crop.totalOrders || 0],
            ["Category",    crop.category?.name || "—"],
            ["Harvest Date",crop.harvestDate ? new Date(crop.harvestDate).toLocaleDateString() : "—"],
          ].map(([k,v]) => (
            <div key={k}>
              <div style={{fontSize:11,color:"var(--text-4)",textTransform:"uppercase",marginBottom:2}}>{k}</div>
              <div style={{fontWeight:600,fontSize:13}}>{String(v)}</div>
            </div>
          ))}
        </div>
        {crop.description && <p style={{fontSize:13,color:"var(--text-2)",marginBottom:14,lineHeight:1.6}}>{crop.description}</p>}
        <div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>
          <button className="btn btn-primary btn-sm" onClick={() => { onClose(); onEdit(crop); }}>
            <span style={{width:13,height:13}}>{Ic.edit}</span> Update
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => { onClose(); onDelete(crop._id); }}>
            <span style={{width:13,height:13}}>{Ic.trash}</span> Delete
          </button>
        </div>
        {ratedReviews.length > 0 && (
          <div style={{borderTop:"1px solid var(--border)",paddingTop:16}}>
            <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>Trader Ratings ({ratedReviews.length})</div>
            {revLoading ? (
              <div style={{textAlign:"center",padding:20}}><span className="spinner" style={{width:22,height:22,margin:"0 auto"}} /></div>
            ) : (
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {ratedReviews.map(r => (
                  <div key={r._id} style={{background:"var(--bg-input)",borderRadius:10,padding:"12px 14px",border:"1px solid var(--border)",display:"flex",gap:12,alignItems:"flex-start"}}>
                    {r.reviewer?.profilePicture?.secure_url ? (
                      <img src={r.reviewer.profilePicture.secure_url} alt="" style={{width:36,height:36,borderRadius:"50%",objectFit:"cover",flexShrink:0}} />
                    ) : (
                      <div style={{width:36,height:36,borderRadius:"50%",background:"var(--accent)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:700,fontSize:14,flexShrink:0}}>
                        {(r.reviewer?.userName || "T")[0].toUpperCase()}
                      </div>
                    )}
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                        <span style={{fontWeight:600,fontSize:13}}>{r.reviewer?.userName || "Trader"}</span>
                        <div style={{display:"flex",alignItems:"center",gap:3}}>
                          {[1,2,3,4,5].map(n => (
                            <span key={n} style={{width:12,height:12,display:"inline-flex",color:n<=(r.productRating||r.rating)?"#f59e0b":"var(--border)"}}>
                              {Ic.star}
                            </span>
                          ))}
                          <span style={{fontSize:11,color:"var(--text-3)",marginLeft:2}}>{(r.productRating||r.rating)}/5</span>
                        </div>
                      </div>
                      {r.comment && <p style={{fontSize:12,color:"var(--text-2)",margin:0,lineHeight:1.5}}>{r.comment}</p>}
                      <div style={{fontSize:10,color:"var(--text-4)",marginTop:4}}>{new Date(r.createdAt).toLocaleDateString()}</div>
                    </div>
                    {r.reviewer?._id && (
                      <button title={`Chat with ${r.reviewer?.userName}`} onClick={() => startChat(r.reviewer._id)}
                        style={{background:"rgba(76,175,80,.1)",border:"1px solid rgba(76,175,80,.3)",borderRadius:8,padding:"6px 8px",cursor:"pointer",color:"var(--accent)",display:"flex",alignItems:"center",flexShrink:0}}>
                        {Ic.msgChat}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const EMPTY_FORM = { name:"", description:"", quantity:"", pricePerUnit:"", unit:"kg", governorate:"", adminProductId:"" };

export default function MyCropsPage() {
  const nav = useNavigate();
  const [crops, setCrops]           = useState([]);
  const [cropTotal, setCropTotal]   = useState(0);
  const [cropPages, setCropPages]   = useState(1);
  const [cropPage, setCropPage]     = useState(1);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [modal, setModal]           = useState(false);
  const [editCrop, setEditCrop]     = useState(null);
  const [detailCrop, setDetailCrop] = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [images, setImages]         = useState([]);
  const [saving, setSaving]         = useState(false);
  const [saveError, setSaveError]   = useState("");
  const [adminProducts, setAdminProducts] = useState([]);
  const [selectedAdminProd, setSelectedAdminProd] = useState(null);
  const [toast, setToast]           = useState(null);

  const showMsg = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const loadCrops = async (page=1) => {
    const { data } = await farmerCropAPI.getMine({ page, limit: 16 });
    const d = data.date || data.data;
    setCrops(d.crops || []);
    setCropTotal(d.total || 0);
    setCropPages(d.pages || 1);
  };

  useEffect(() => {
    Promise.all([
      farmerCropAPI.getMine({ page: 1, limit: 16 }),
      adminMarketAPI.getAll({ limit: 100 }),
    ]).then(([c, am]) => {
      const cd  = c.data.date  || c.data.data;
      const amd = am.data.date || am.data.data;
      setCrops(cd?.crops || []);
      setCropTotal(cd?.total || 0);
      setCropPages(cd?.pages || 1);
      setAdminProducts(amd?.products || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const openAdd  = () => { setEditCrop(null); setForm(EMPTY_FORM); setImages([]); setSaveError(""); setSelectedAdminProd(null); setModal(true); };
  const openEdit = (c) => { setEditCrop(c); setForm({ name:c.name, description:c.description||"", quantity:c.quantity, pricePerUnit:c.pricePerUnit, unit:c.unit||"kg", governorate:c.governorate||"", adminProductId:"" }); setSaveError(""); setModal(true); };

  const saveCrop = async () => {
    if (!form.adminProductId && !editCrop) { setSaveError("Please select a product from the official marketplace."); return; }
    if (!form.quantity || !form.pricePerUnit) { setSaveError("Quantity and price are required."); return; }
    if (!form.governorate) { setSaveError("Governorate is required."); return; }
    if (!editCrop && images.length === 0) { setSaveError("Please upload at least one crop image."); return; }
    if (selectedAdminProd?.officialPrice) {
      const minP = Math.round(selectedAdminProd.officialPrice * 0.8);
      const maxP = Math.round(selectedAdminProd.officialPrice * 1.2);
      if (Number(form.pricePerUnit) < minP || Number(form.pricePerUnit) > maxP) {
        setSaveError(`Price must be between ${minP} and ${maxP} EGP.`); return;
      }
    }
    setSaving(true); setSaveError("");
    try {
      if (editCrop) {
        const { data } = await farmerCropAPI.update(editCrop._id, form);
        const updated = data.date || data.data;
        setCrops(p => p.map(x => x._id === editCrop._id ? updated : x));
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k,v]) => { if(v) fd.append(k,v); });
        images.forEach(f => fd.append("images", f));
        const { data } = await farmerCropAPI.create(fd);
        setCrops(p => [data.date || data.data, ...p]);
      }
      setModal(false);
      showMsg(editCrop ? "Crop updated!" : "Crop listed!");
    } catch (err) { setSaveError(err.response?.data?.message || "Failed to save crop"); }
    setSaving(false);
  };

  const deleteCrop = async (id) => {
    if (!window.confirm("Delete this crop?")) return;
    try { await farmerCropAPI.remove(id); setCrops(p => p.filter(x => x._id !== id)); showMsg("Crop deleted."); }
    catch(e) { showMsg(e.response?.data?.message || "Failed", "error"); }
  };

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}));
  const filteredCrops = search ? crops.filter(c => c.name.toLowerCase().includes(search.toLowerCase())) : crops;

  if (loading) return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300}}>
      <span className="spinner" style={{width:32,height:32}} />
    </div>
  );

  return (
    <div className="fade-up">
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,
          background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header" style={{marginBottom:16}}>
        <div className="section-title">My Crops ({cropTotal})</div>
        <button className="btn btn-primary btn-sm" onClick={openAdd}>
          <span style={{width:14,height:14}}>{Ic.plus}</span> Add Crop
        </button>
      </div>

      <div style={{marginBottom:16}}>
        <div className="search-bar" style={{maxWidth:320}}>
          <span style={{width:16,height:16}}>{Ic.search}</span>
          <input placeholder="Search crops..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="product-grid">
        {filteredCrops.map(c => (
          <div key={c._id} className="product-card" style={{cursor:"pointer"}} onClick={() => setDetailCrop(c)}>
            <div className="product-img">
              {c.images?.[0]?.secure_url
                ? <img src={c.images[0].secure_url} alt={c.name} />
                : <div style={{color:"var(--text-4)",display:"flex",alignItems:"center",justifyContent:"center",height:"100%"}}>
                    <span style={{width:40,height:40,opacity:0.3}}>{Ic.crops}</span>
                  </div>}
            </div>
            <div className="product-body">
              <div className="product-name">{c.name}</div>
              <div className="product-price">EGP {c.pricePerUnit}/{c.unit}</div>
              <div style={{fontSize:12,color:"var(--text-3)",margin:"4px 0",display:"flex",alignItems:"center",gap:4}}>
                <span style={{width:12,height:12}}>{Ic.pin}</span> {c.quantity} {c.unit} · {c.governorate || "—"}
              </div>
              <div style={{marginBottom:6}}><StarRating value={c.averageRating||0} count={c.reviewCount||0} /></div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:8,flexWrap:"wrap",gap:6}}>
                <span className={`badge ${c.status==="available"?"badge-success":c.status==="rejected"?"badge-danger":"badge-neutral"}`}>{c.status}</span>
                <div style={{display:"flex",gap:6}} onClick={e => e.stopPropagation()}>
                  <button className="btn btn-ghost btn-sm btn-icon" title="Edit" onClick={() => openEdit(c)}>
                    <span style={{width:14,height:14}}>{Ic.edit}</span>
                  </button>
                  <button className="btn btn-danger btn-sm btn-icon" title="Delete" onClick={() => deleteCrop(c._id)}>
                    <span style={{width:14,height:14}}>{Ic.trash}</span>
                  </button>
                </div>
              </div>
              {c.status === "rejected" && c.rejectionReason && (
                <div className="alert alert-error" style={{padding:"6px 10px",fontSize:11,marginTop:6,display:"flex",alignItems:"center",gap:4}}>
                  <span style={{width:12,height:12}}>{Ic.warn}</span> {c.rejectionReason}
                </div>
              )}
            </div>
          </div>
        ))}
        {filteredCrops.length === 0 && (
          <div style={{gridColumn:"1/-1",textAlign:"center",padding:48,color:"var(--text-3)"}}>
            No crops yet. Add your first crop.
          </div>
        )}
      </div>

      {cropPages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={cropPage===1} onClick={() => { setCropPage(p=>p-1); loadCrops(cropPage-1); }}>&#8249;</button>
          {[...Array(cropPages)].map((_,i) => <button key={i} className={`page-btn ${cropPage===i+1?"active":""}`} onClick={() => { setCropPage(i+1); loadCrops(i+1); }}>{i+1}</button>)}
          <button className="page-btn" disabled={cropPage===cropPages} onClick={() => { setCropPage(p=>p+1); loadCrops(cropPage+1); }}>&#8250;</button>
        </div>
      )}

      {detailCrop && (
        <CropDetailModal
          crop={detailCrop}
          nav={nav}
          onClose={() => setDetailCrop(null)}
          onEdit={(c) => { setDetailCrop(null); openEdit(c); }}
          onDelete={(id) => { setDetailCrop(null); deleteCrop(id); }}
        />
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editCrop ? "Edit Crop" : "Add New Crop"}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>
                <span style={{width:16,height:16}}>{Ic.close}</span>
              </button>
            </div>
            {saveError && (
              <div className="alert alert-error" style={{marginBottom:12,display:"flex",alignItems:"center",gap:6}}>
                <span style={{width:14,height:14}}>{Ic.warn}</span> {saveError}
              </div>
            )}
            <div className="field">
              <label style={{fontWeight:700}}>Official Marketplace Product <span style={{color:"var(--danger)"}}>*</span></label>
              <select value={form.adminProductId}
                onChange={e => {
                  const prod = adminProducts.find(p => p._id === e.target.value);
                  setSelectedAdminProd(prod || null);
                  setForm(f => ({ ...f, adminProductId: e.target.value, unit: prod?.unit || f.unit, name: prod?.name || f.name }));
                }}
                style={{ border: !form.adminProductId && !editCrop ? "1px solid var(--danger)" : undefined }}
                disabled={!!editCrop}>
                <option value="">-- Select Product --</option>
                {adminProducts.map(p => (
                  <option key={p._id} value={p._id}>{p.name} — {p.officialPrice} EGP/{p.unit}</option>
                ))}
              </select>
            </div>
            {selectedAdminProd && (
              <div style={{background:"var(--accent-glow,rgba(76,175,80,.08))",border:"1px solid var(--border)",borderRadius:8,padding:"8px 12px",fontSize:13,marginBottom:8}}>
                Reference: <strong>{selectedAdminProd.name}</strong> — {selectedAdminProd.officialPrice} EGP
                &nbsp;(Range: {Math.round(selectedAdminProd.officialPrice*0.8)}–{Math.round(selectedAdminProd.officialPrice*1.2)} EGP)
              </div>
            )}
            <div className="field-row">
              <div className="field"><label>Quantity</label><input type="number" min="0" value={form.quantity} onChange={set("quantity")} /></div>
              <div className="field"><label>Price (EGP)</label><input type="number" min="0" value={form.pricePerUnit} onChange={set("pricePerUnit")} /></div>
            </div>
            <div className="field">
              <label>Governorate <span style={{color:"var(--danger)"}}>*</span></label>
              <select value={form.governorate} onChange={set("governorate")}>
                <option value="">-- Select Governorate --</option>
                {EGYPT_GOVERNORATES.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="field"><label>Description</label><textarea value={form.description} onChange={set("description")} placeholder="Describe your crop..." /></div>
            {!editCrop && (
              <div className="field">
                <label>Crop Images <span style={{color:"var(--danger)"}}>*</span>
                  <span style={{fontSize:11,color:"var(--text-3)",fontWeight:400,marginLeft:6}}>(Required — up to 5)</span>
                </label>
                <input type="file" accept="image/*" multiple onChange={e => setImages(Array.from(e.target.files))}
                  style={{color:"var(--text-2)",fontSize:13,borderRadius:8,padding:6}} />
                {images.length > 0 && <div style={{fontSize:12,color:"var(--accent)",marginTop:4}}>{images.length} image(s) selected</div>}
              </div>
            )}
            <div style={{display:"flex",gap:10,marginTop:4}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{flex:1}} onClick={saveCrop} disabled={saving}>
                {saving ? "Saving..." : (editCrop ? "Update" : "Add Crop")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
