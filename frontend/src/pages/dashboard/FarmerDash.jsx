import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { farmerCropAPI, orderAPI, adminMarketAPI, reviewAPI, complaintAPI, chatAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const COLORS  = ["#4caf50","#42a5f5","#ff9800","#ef5350","#ab47bc"];
const STATUS_COLOR = { pending:"badge-warning", accepted:"badge-info", rejected:"badge-danger", completed:"badge-success", cancelled:"badge-neutral", refunded:"badge-danger" };

const EGYPT_GOVERNORATES = [
  "Cairo","Alexandria","Giza","Qalyubia","Port Said","Suez","Dakahlia","Sharqia","Kafr El Sheikh",
  "Gharbia","Menoufia","Beheira","Ismailia","Damietta","Fayoum","Beni Suef","Minya","Asyut",
  "Sohag","Qena","Luxor","Aswan","Red Sea","New Valley","Matrouh","North Sinai","South Sinai"
];

/* ─── Icons ─────────────────────────────────────────── */
const Ic = {
  plus:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  edit:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  trash:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  star:    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" style={{color:"#f59e0b"}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  orders:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>,
  crops:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>,
  chat:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  market:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  search:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  warn:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  pin:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  chart:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  pending: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  bot:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><circle cx="8" cy="16" r="1" fill="currentColor"/><circle cx="16" cy="16" r="1" fill="currentColor"/></svg>,
  send:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  close:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  msgChat: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  alert:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  money:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
};

/* ─── Star Rating Display ───────────────────────────── */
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

/* ─── Crop Detail Modal ─────────────────────────────── */
function CropDetailModal({ crop, onClose, onEdit, onDelete, nav }) {
  const [reviews, setReviews]     = useState([]);
  const [revLoading, setRevLoading] = useState(true);

  useEffect(() => {
    reviewAPI.getByCrop(crop._id, { limit: 50 })
      .then(r => { const d = r.data?.data || r.data?.date || {}; setReviews(d.reviews || []); })
      .catch(() => {})
      .finally(() => setRevLoading(false));
  }, [crop._id]);

  const startChat = async (reviewerId) => {
    try {
      await chatAPI.start({ participantId: reviewerId });
      nav("/dashboard/chat");
    } catch(e) { alert(e.response?.data?.message || "Failed to open chat"); }
  };

  const ratedReviews = reviews.filter(r => r.productRating || r.rating);

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9000,padding:20,overflowY:"auto"}}>
      <div style={{background:"var(--bg-card,var(--bg))",borderRadius:18,width:560,maxWidth:"100%",padding:28,position:"relative",maxHeight:"88vh",overflowY:"auto",border:"1px solid var(--border)"}}>
        <button onClick={onClose} style={{position:"absolute",top:14,right:14,background:"none",border:"none",cursor:"pointer",color:"var(--text-3)",display:"flex",width:28,height:28,alignItems:"center",justifyContent:"center",borderRadius:"50%"}}>
          <span style={{width:16,height:16}}>{Ic.close}</span>
        </button>

        {crop.images?.[0]?.secure_url && (
          <img src={crop.images[0].secure_url} alt={crop.name}
            style={{width:"100%",height:190,objectFit:"cover",borderRadius:12,marginBottom:16}} />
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

        {crop.priceTiers?.length > 1 && (
          <div style={{marginBottom:14,padding:"10px 14px",background:"rgba(76,175,80,.07)",borderRadius:8,border:"1px solid rgba(76,175,80,.2)"}}>
            <div style={{fontSize:12,fontWeight:700,marginBottom:6}}>Dual-Price Tiers</div>
            {crop.priceTiers.map((t,i) => (
              <div key={i} style={{fontSize:12,color:"var(--text-2)",marginBottom:2}}>
                Tier {i+1}: {t.quantity} {crop.unit} @ {t.pricePerUnit} EGP
              </div>
            ))}
          </div>
        )}

        {crop.description && (
          <p style={{fontSize:13,color:"var(--text-2)",marginBottom:14,lineHeight:1.6}}>{crop.description}</p>
        )}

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
            <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>
              Trader Ratings ({ratedReviews.length})
            </div>
            {revLoading ? (
              <div style={{textAlign:"center",padding:20}}><span className="spinner" style={{width:22,height:22,margin:"0 auto"}} /></div>
            ) : (
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {ratedReviews.map(r => (
                  <div key={r._id} style={{background:"var(--bg-input)",borderRadius:10,padding:"12px 14px",border:"1px solid var(--border)",display:"flex",gap:12,alignItems:"flex-start"}}>
                    {r.reviewer?.profilePicture?.secure_url ? (
                      <img src={r.reviewer.profilePicture.secure_url} alt=""
                        style={{width:36,height:36,borderRadius:"50%",objectFit:"cover",flexShrink:0}} />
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
                      <button
                        title={`Chat with ${r.reviewer?.userName}`}
                        onClick={() => startChat(r.reviewer._id)}
                        style={{background:"rgba(76,175,80,.1)",border:"1px solid rgba(76,175,80,.3)",borderRadius:8,
                          padding:"6px 8px",cursor:"pointer",color:"var(--accent)",display:"flex",alignItems:"center",flexShrink:0}}>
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

/* ─── Crop name cell (supports multi-item + deleted) ── */
function CropCell({ order }) {
  if (order.items && order.items.length > 0) {
    return (
      <span>
        {order.items.map((item, i) => (
          <span key={i}>
            {i > 0 && <span style={{color:"var(--text-4)"}}>, </span>}
            {item.cropNameSnapshot || "—"}
            {item.productDeleted && <span style={{fontSize:10,color:"#ef4444",marginLeft:3}}>(Deleted)</span>}
          </span>
        ))}
      </span>
    );
  }
  return (
    <span>
      {order.farmerCrop?.name || order.cropNameSnapshot || "—"}
      {order.productDeleted && !order.farmerCrop && (
        <span style={{fontSize:10,color:"#ef4444",marginLeft:3}}>(Deleted)</span>
      )}
    </span>
  );
}

/* ─── Constants ─────────────────────────────────────── */
const EMPTY_FORM = { name:"", description:"", quantity:"", pricePerUnit:"", unit:"kg", governorate:"", adminProductId:"" };

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════ */
export default function FarmerDash() {
  const nav = useNavigate();
  const { user } = useAuth();

  const [crops, setCrops]           = useState([]);
  const [recentOrders, setOrders]   = useState([]);
  const [analytics, setAnalytics]   = useState(null);
  const [cropAnalytics, setCropAn]  = useState(null);
  const [loading, setLoading]       = useState(true);
  const [cropPage, setCropPage]     = useState(1);
  const [cropTotal, setCropTotal]   = useState(0);
  const [cropPages, setCropPages]   = useState(1);
  const [modal, setModal]           = useState(false);
  const [editCrop, setEditCrop]     = useState(null);
  const [detailCrop, setDetailCrop] = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [images, setImages]         = useState([]);
  const [saving, setSaving]         = useState(false);
  const [saveError, setSaveError]   = useState("");
  const [search, setSearch]         = useState("");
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
      orderAPI.getMine({ limit: 5 }),
      orderAPI.getAnalytics(),
      farmerCropAPI.getAnalytics(),
      adminMarketAPI.getAll({ limit: 100 }),
    ]).then(([c, o, oa, ca, am]) => {
      const cd  = c.data.date  || c.data.data;
      const od  = o.data.date  || o.data.data;
      const oad = oa.data.date || oa.data.data;
      const cad = ca.data.date || ca.data.data;
      const amd = am.data.date || am.data.data;
      setCrops(cd?.crops || []);
      setCropTotal(cd?.total || 0);
      setCropPages(cd?.pages || 1);
      setOrders(od?.orders || []);
      setAnalytics(oad);
      setCropAn(cad);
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

  const completedCount   = (analytics?.ordersByStatus||[]).find(s=>s._id==="completed")?.count || 0;
  const pendingCount     = (analytics?.ordersByStatus||[]).find(s=>s._id==="pending")?.count || 0;
  const totalOrdersCount = cropAnalytics?.totalOrders || 0;

  const monthlyOrders = (analytics?.monthlyOrders||[]).map(r => ({
    name: MONTHS[(r._id?.month||1)-1], Orders: r.count,
  }));
  const orderStatus = (analytics?.ordersByStatus||[]).map(s => ({ name: s._id, value: s.count }));

  const totalEarnings = (analytics?.revenueByMonth||[]).reduce((s,r) => s + (r.total||0), 0);

  const navCards = [
    { label:"My Orders",       sub:"Track incoming orders",     to:"/dashboard/orders",          color:"#42a5f5", icon:Ic.orders },
    { label:"Official Market", sub:"Browse official products",  to:"/dashboard/official-market", color:"#4caf50", icon:Ic.market },
    { label:"Analytics",       sub:"View detailed insights",    to:"/dashboard/analytics",       color:"#ff9800", icon:Ic.chart  },
    { label:"Chat",            sub:"Message traders",           to:"/dashboard/chat",            color:"#ab47bc", icon:Ic.chat   },
  ];

  return (
    <div className="fade-up">
      {/* Toast */}
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,
          background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,
          boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
          {toast.msg}
        </div>
      )}

      {/* ── Stats Cards ──────────────────────────────────── */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
        {[
          { label:"Total Crops",      value: cropAnalytics?.totalCrops || 0,    icon:Ic.crops,   color:"green"  },
          { label:"Active Crops",     value: cropAnalytics?.availableCrops || 0,icon:Ic.check,   color:"blue"   },
          { label:"Total Orders",     value: totalOrdersCount,                   icon:Ic.orders,  color:"orange" },
          { label:"Total Earnings",   value: `EGP ${totalEarnings.toLocaleString()}`, icon:Ic.money, color:"red" },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{fontSize: typeof s.value==="string"?18:26}}>{s.value}</div>
            </div>
            <div className={`stat-icon ${s.color}`}><span style={{width:22,height:22}}>{s.icon}</span></div>
          </div>
        ))}
      </div>

      {/* ── Charts ───────────────────────────────────────── */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:20}}>
        <div className="card">
          <div className="card-header"><div className="card-title">Monthly Orders</div></div>
          {monthlyOrders.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyOrders}>
                <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
                <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
                <Bar dataKey="Orders" fill="#4caf50" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:32}}>No order data yet</p>}
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">Order Status</div></div>
          {orderStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={orderStatus} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value">
                  {orderStatus.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:32}}>No orders yet</p>}
        </div>
      </div>

      {/* ── Navigation Cards ─────────────────────────────── */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12,marginBottom:20}}>
        {navCards.map(c => (
          <div key={c.to} className="card"
            style={{cursor:"pointer",borderLeft:`3px solid ${c.color}`,padding:"18px 22px",display:"flex",alignItems:"center",gap:16,transition:"transform .15s,box-shadow .15s"}}
            onClick={() => nav(c.to)}
            onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 6px 20px rgba(0,0,0,.12)";}}
            onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="";}}>
            <div style={{flexShrink:0,width:36,height:36,borderRadius:10,background:`${c.color}18`,display:"flex",alignItems:"center",justifyContent:"center",color:c.color}}>
              <span style={{width:20,height:20}}>{c.icon}</span>
            </div>
            <div>
              <div style={{fontWeight:700,fontSize:15}}>{c.label}</div>
              <div style={{fontSize:12,color:"var(--text-3)",marginTop:2}}>{c.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Recent Orders ────────────────────────────────── */}
      {recentOrders.length > 0 && (
        <div className="card" style={{marginBottom:20}}>
          <div className="card-header">
            <div className="card-title">Recent Orders</div>
            <button className="btn btn-ghost btn-sm" onClick={() => nav("/dashboard/orders")}>View All</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Buyer</th><th>Crop</th><th>Qty</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {recentOrders.slice(0,5).map(o => {
                  const buyerName = o.buyer?.userName || o.buyerNameSnapshot || "—";
                  const buyerGone = o.buyerDeleted || (!o.buyer && o.buyerNameSnapshot);
                  return (
                    <tr key={o._id}>
                      <td style={{fontWeight:600}}>
                        {buyerName}
                        {buyerGone && <span style={{fontSize:10,color:"#ef4444",marginLeft:3}}>(Deleted)</span>}
                      </td>
                      <td><CropCell order={o} /></td>
                      <td>{o.quantity} {o.cropUnitSnapshot || o.farmerCrop?.unit}</td>
                      <td style={{color:"var(--accent)",fontWeight:700}}>EGP {o.totalPrice?.toLocaleString()}</td>
                      <td><span className={`badge ${STATUS_COLOR[o.status]||"badge-neutral"}`}>{o.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
