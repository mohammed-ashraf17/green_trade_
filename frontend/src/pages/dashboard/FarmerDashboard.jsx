import React, { useState, useEffect, useCallback } from 'react';
import { farmerCropAPI, orderAPI, adminMarketAPI, reviewAPI, complaintAPI, chatAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LanguageContext';

/* ── Icons ────────────────────────────────────────────── */
const EditIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const PlusIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const TrashIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const StarIcon    = ({filled, size=12}) => <svg viewBox="0 0 24 24" fill={filled?"#f9a825":"none"} stroke="#f9a825" strokeWidth="2" style={{width:size,height:size}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const ChatIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
const XIcon       = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;

const statusClass = s => ({
  available:'badge-active', sold_out:'badge-suspended', hidden:'badge-neutral',
  rejected:'badge-danger',  pending:'badge-warning',    accepted:'badge-info',
  completed:'badge-success',cancelled:'badge-suspended', refunded:'badge-danger',
})[s] || 'badge-neutral';

function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination" style={{marginTop:16}}>
      <button className="page-btn" disabled={page===1} onClick={() => onChange(page-1)}>‹</button>
      {[...Array(Math.min(pages,10))].map((_,i) => (
        <button key={i} className={`page-btn ${page===i+1?'active':''}`} onClick={() => onChange(i+1)}>{i+1}</button>
      ))}
      <button className="page-btn" disabled={page===pages} onClick={() => onChange(page+1)}>›</button>
    </div>
  );
}

/* ── Toast ─────────────────────────────────────────────── */
function Toast({msg, type}) {
  return (
    <div style={{position:'fixed',top:20,right:20,zIndex:9999,padding:'12px 20px',borderRadius:10,
      background:type==='error'?'#ef4444':'#22c55e',color:'#fff',fontWeight:600,boxShadow:'0 4px 20px rgba(0,0,0,.3)'}}>
      {msg}
    </div>
  );
}

/* ── Add-Stock Modal ──────────────────────────────────── */
function AddStockModal({ crop, onClose, onDone }) {
  const [qty, setQty]       = useState('');
  const [opt, setOpt]       = useState('same');
  const [newPrice, setNewP] = useState('');
  const [desc, setDesc]     = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const submit = async () => {
    if (!qty || Number(qty) <= 0) return setErr('Enter a valid quantity');
    if ((opt === 'unified' || opt === 'separate') && !newPrice) return setErr('Enter a new price');
    setSaving(true); setErr('');
    try {
      await farmerCropAPI.addStock(crop._id, {
        addQuantity: Number(qty),
        priceOption: opt === 'same' ? null : opt,
        newPrice: newPrice ? Number(newPrice) : undefined,
        description: desc || undefined,
      });
      onDone();
    } catch(e) { setErr(e.response?.data?.message || 'Failed to update stock'); }
    setSaving(false);
  };

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.6)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9000}}>
      <div className="card" style={{width:460,padding:28}}>
        <h3 style={{marginBottom:16}}>Add Stock — {crop.name}</h3>
        {err && <div className="alert alert-error" style={{marginBottom:12}}>{err}</div>}
        <div className="form-group">
          <label className="form-label">Quantity to add (kg)</label>
          <input className="form-input" type="number" value={qty} onChange={e=>setQty(e.target.value)} placeholder="e.g. 200" />
        </div>
        <div className="form-group">
          <label className="form-label">Pricing option</label>
          <select className="form-input" value={opt} onChange={e=>setOpt(e.target.value)}>
            <option value="same">Keep current price ({crop.pricePerUnit} EGP)</option>
            <option value="unified">Change price for ALL stock</option>
            <option value="separate">New batch at a DIFFERENT price</option>
          </select>
        </div>
        {(opt==='unified'||opt==='separate') && (
          <div className="form-group">
            <label className="form-label">New price (EGP)</label>
            <input className="form-input" type="number" value={newPrice} onChange={e=>setNewP(e.target.value)} placeholder="e.g. 45" />
          </div>
        )}
        {opt==='separate' && (
          <div className="form-group">
            <label className="form-label">Description (optional)</label>
            <input className="form-input" value={desc} onChange={e=>setDesc(e.target.value)} placeholder="e.g. Fresh harvest" />
          </div>
        )}
        <div style={{display:'flex',gap:10,marginTop:8}}>
          <button className="btn btn-primary btn-sm" onClick={submit} disabled={saving}>{saving?'Saving…':'Add Stock'}</button>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

/* ── Edit Crop Modal ──────────────────────────────────── */
function EditCropModal({ crop, onClose, onDone }) {
  const [desc, setDesc]     = useState(crop.description || '');
  const [price, setPrice]   = useState(crop.pricePerUnit || '');
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const submit = async () => {
    setSaving(true); setErr('');
    try {
      await farmerCropAPI.update(crop._id, { description: desc, pricePerUnit: price ? Number(price) : undefined });
      onDone();
    } catch(e) { setErr(e.response?.data?.message || 'Update failed'); }
    setSaving(false);
  };

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.6)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9000}}>
      <div className="card" style={{width:440,padding:28}}>
        <h3 style={{marginBottom:16}}>Edit — {crop.name}</h3>
        {err && <div className="alert alert-error" style={{marginBottom:12}}>{err}</div>}
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-input" rows={3} value={desc} onChange={e=>setDesc(e.target.value)} style={{resize:'vertical'}} />
        </div>
        <div className="form-group">
          <label className="form-label">Price per kg (EGP) — leave blank to keep current</label>
          <input className="form-input" type="number" value={price} onChange={e=>setPrice(e.target.value)} />
        </div>
        <div style={{display:'flex',gap:10,marginTop:8}}>
          <button className="btn btn-primary btn-sm" onClick={submit} disabled={saving}>{saving?'Saving…':'Save Changes'}</button>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

/* ── Crop Detail Modal (with reviews + chat icon) ──────── */
function CropDetailModal({ crop, onClose, onEdit, onDelete, onAddStock }) {
  const [reviews, setReviews] = useState([]);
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
      window.location.href = '/dashboard/messages';
    } catch(e) { alert(e.response?.data?.message || 'Failed to open chat'); }
  };

  const hasRatings = reviews.some(r => r.productRating || r.rating);

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.65)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9000,overflowY:'auto',padding:20}}>
      <div className="card" style={{width:560,maxWidth:'100%',padding:28,position:'relative',maxHeight:'85vh',overflowY:'auto'}}>
        <button onClick={onClose} style={{position:'absolute',top:16,right:16,background:'none',border:'none',cursor:'pointer',color:'var(--text-3)',display:'flex'}}><XIcon /></button>

        {/* Crop Image */}
        {crop.images?.[0]?.secure_url && (
          <img src={crop.images[0].secure_url} alt={crop.name}
            style={{width:'100%',height:180,objectFit:'cover',borderRadius:10,marginBottom:16}} />
        )}

        <h3 style={{marginBottom:4,fontSize:20}}>{crop.name}</h3>
        <span className={`badge ${statusClass(crop.status)}`} style={{marginBottom:12,display:'inline-block'}}>{crop.status?.replace('_',' ')}</span>

        {/* Details grid */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:16,background:'var(--bg-2,var(--bg))',borderRadius:10,padding:14}}>
          {[
            ['Quantity', `${crop.quantity} ${crop.unit}`],
            ['Price', `${crop.pricePerUnit} EGP/${crop.unit}`],
            ['Governorate', crop.governorate || '—'],
            ['Total Orders', crop.totalOrders || 0],
            ['Category', crop.category?.name || '—'],
            ['Harvest Date', crop.harvestDate ? new Date(crop.harvestDate).toLocaleDateString() : '—'],
          ].map(([k,v]) => (
            <div key={k}>
              <div style={{fontSize:11,color:'var(--text-4)',textTransform:'uppercase',marginBottom:2}}>{k}</div>
              <div style={{fontWeight:600,fontSize:13}}>{v}</div>
            </div>
          ))}
        </div>

        {crop.description && (
          <p style={{fontSize:13,color:'var(--text-2)',marginBottom:16,lineHeight:1.6}}>{crop.description}</p>
        )}

        {/* Price tiers */}
        {crop.priceTiers?.length > 1 && (
          <div style={{marginBottom:16,padding:'10px 14px',background:'rgba(76,175,80,.07)',borderRadius:8,border:'1px solid rgba(76,175,80,.2)'}}>
            <div style={{fontSize:12,fontWeight:700,marginBottom:6}}>Dual-Price Tiers</div>
            {crop.priceTiers.map((t,i) => (
              <div key={i} style={{fontSize:12,color:'var(--text-2)',marginBottom:2}}>
                Tier {i+1}: {t.quantity} kg @ {t.pricePerUnit} EGP
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div style={{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'}}>
          <button className="btn btn-primary btn-sm" onClick={() => { onClose(); onEdit(); }}>
            <EditIcon /> Update
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => { onClose(); onAddStock(); }}>
            <PlusIcon /> Add Stock
          </button>
          <button className="btn btn-sm" style={{background:'rgba(239,68,68,.1)',color:'#ef4444',border:'1px solid rgba(239,68,68,.2)'}}
            onClick={() => { onClose(); onDelete(); }}>
            <TrashIcon /> Delete
          </button>
        </div>

        {/* Trader Ratings — only if there are actual ratings */}
        {hasRatings && (
          <div>
            <div style={{fontWeight:700,fontSize:14,marginBottom:12,borderTop:'1px solid var(--border)',paddingTop:14}}>
              Trader Ratings & Reviews ({reviews.filter(r=>r.productRating||r.rating).length})
            </div>
            {revLoading ? (
              <div style={{textAlign:'center',padding:20}}><span className="spinner" style={{width:24,height:24,margin:'0 auto'}} /></div>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:10}}>
                {reviews.filter(r => r.productRating || r.rating).map(r => (
                  <div key={r._id} style={{background:'var(--bg-2,var(--bg))',borderRadius:10,padding:'12px 14px',border:'1px solid var(--border)',display:'flex',gap:12,alignItems:'flex-start'}}>
                    {r.reviewer?.profilePicture?.secure_url ? (
                      <img src={r.reviewer.profilePicture.secure_url} alt=""
                        style={{width:36,height:36,borderRadius:'50%',objectFit:'cover',flexShrink:0}} />
                    ) : (
                      <div style={{width:36,height:36,borderRadius:'50%',background:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontWeight:700,fontSize:14,flexShrink:0}}>
                        {(r.reviewer?.userName||'T')[0].toUpperCase()}
                      </div>
                    )}
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                        <span style={{fontWeight:600,fontSize:13}}>{r.reviewer?.userName || 'Trader'}</span>
                        <div style={{display:'flex',alignItems:'center',gap:4}}>
                          {/* Stars */}
                          {[1,2,3,4,5].map(n => <StarIcon key={n} filled={n<=(r.productRating||r.rating)} size={13} />)}
                          <span style={{fontSize:11,color:'var(--text-3)',marginLeft:2}}>{(r.productRating||r.rating)}/5</span>
                        </div>
                      </div>
                      {r.comment && <p style={{fontSize:12,color:'var(--text-2)',margin:0,lineHeight:1.5}}>{r.comment}</p>}
                      <div style={{fontSize:10,color:'var(--text-4)',marginTop:4}}>{new Date(r.createdAt).toLocaleDateString()}</div>
                    </div>
                    {/* Chat icon */}
                    {r.reviewer?._id && (
                      <button
                        title={`Chat with ${r.reviewer?.userName}`}
                        onClick={() => startChat(r.reviewer._id)}
                        style={{background:'rgba(76,175,80,.1)',border:'1px solid rgba(76,175,80,.3)',borderRadius:8,padding:'6px 8px',cursor:'pointer',color:'var(--accent)',display:'flex',alignItems:'center',flexShrink:0}}>
                        <ChatIcon />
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

/* ── New Listing Form ─────────────────────────────────── */
function NewListingForm({ adminProducts, onDone, onCancel }) {
  const [form, setForm] = useState({ adminProductId:'', quantity:'', pricePerUnit:'', description:'', governorate:'' });
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');
  const selectedProd = adminProducts.find(p => p._id === form.adminProductId);

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}));

  const submit = async () => {
    if (!form.adminProductId) return setErr('Select a product');
    if (Number(form.quantity) < 500) return setErr('Minimum 500 kg required');
    if (!form.pricePerUnit) return setErr('Enter a price');
    setSaving(true); setErr('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => { if(v) fd.append(k,v); });
      await farmerCropAPI.create(fd);
      onDone();
    } catch(e) { setErr(e.response?.data?.message || 'Failed to create listing'); }
    setSaving(false);
  };

  return (
    <div style={{padding:'20px',borderBottom:'1px solid var(--border)',background:'rgba(76,175,80,.05)'}}>
      {err && <div className="alert alert-error" style={{marginBottom:12}}>{err}</div>}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
        <div className="form-group">
          <label className="form-label">Product *</label>
          <select className="form-input" value={form.adminProductId} onChange={set('adminProductId')}>
            <option value="">— Select from marketplace —</option>
            {adminProducts.map(p => <option key={p._id} value={p._id}>{p.name} (ref: {p.officialPrice} EGP)</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Quantity (kg) — min 500 *</label>
          <input className="form-input" type="number" value={form.quantity} onChange={set('quantity')} placeholder="e.g. 1000" />
        </div>
        <div className="form-group">
          <label className="form-label">Price / kg (EGP) *
            {selectedProd && <span style={{color:'var(--text-3)',marginLeft:6,fontWeight:400}}>range: {Math.round(selectedProd.officialPrice*.8)}–{Math.round(selectedProd.officialPrice*1.2)} EGP</span>}
          </label>
          <input className="form-input" type="number" value={form.pricePerUnit} onChange={set('pricePerUnit')} placeholder="e.g. 45" />
        </div>
        <div className="form-group">
          <label className="form-label">Governorate</label>
          <input className="form-input" value={form.governorate} onChange={set('governorate')} placeholder="e.g. Cairo" />
        </div>
        <div className="form-group" style={{gridColumn:'1 / -1'}}>
          <label className="form-label">Description</label>
          <input className="form-input" value={form.description} onChange={set('description')} placeholder="Optional description" />
        </div>
      </div>
      <div style={{display:'flex',gap:10,marginTop:12}}>
        <button className="btn btn-primary btn-sm" onClick={submit} disabled={saving}>{saving?'Listing…':'List Crop'}</button>
        <button className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

/* ── Crop Name renderer — handles deleted products ─────── */
function CropCell({ order }) {
  // Multi-item order
  if (order.items && order.items.length > 0) {
    return (
      <div style={{display:'flex',flexDirection:'column',gap:2}}>
        {order.items.map((item, i) => {
          const name = item.cropNameSnapshot || '—';
          return (
            <span key={i} style={{fontSize:12}}>
              {name}
              {item.productDeleted && (
                <span style={{fontSize:10,color:'#ef4444',marginLeft:4}}>(Deleted)</span>
              )}
            </span>
          );
        })}
      </div>
    );
  }
  // Single item
  const name = order.farmerCrop?.name || order.cropNameSnapshot || '—';
  return (
    <span>
      {name}
      {order.productDeleted && !order.farmerCrop && (
        <span style={{fontSize:10,color:'#ef4444',marginLeft:4}}>(Deleted)</span>
      )}
    </span>
  );
}

/* ── Main Component ───────────────────────────────────── */
export default function FarmerDashboard() {
  const { user }  = useAuth();
  const { isAr }  = useLang();

  // Data
  const [crops, setCrops]           = useState([]);
  const [orders, setOrders]         = useState([]);
  const [recentOrders, setRecent]   = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [adminProds, setAdminProds] = useState([]);
  const [loading, setLoading]       = useState(true);

  // Stats (derived from API totals)
  const [totalCrops, setTotalCrops]     = useState(0);
  const [totalOrders, setTotalOrders]   = useState(0);

  // Pagination — crops
  const [cropPage, setCropPage]   = useState(1);
  const [cropPages, setCropPages] = useState(1);
  // Pagination — orders table
  const [ordPage, setOrdPage]     = useState(1);
  const [ordPages, setOrdPages]   = useState(1);
  // Pagination — complaints
  const [compPage, setCompPage]   = useState(1);
  const COMP_PER_PAGE = 20;

  // Modals / UI
  const [showNew, setShowNew]           = useState(false);
  const [editCrop, setEditCrop]         = useState(null);
  const [addStockCrop, setAddStockCrop] = useState(null);
  const [detailCrop, setDetailCrop]     = useState(null);
  const [toast, setToast]               = useState(null);

  // Complaint form
  const [showCompForm, setShowCompForm] = useState(false);
  const [compSubject, setCompSubject]   = useState('');
  const [compDetails, setCompDetails]   = useState('');
  const [compSubmitting, setCompSubmitting] = useState(false);

  const showMsg = (msg, type='success') => { setToast({msg,type}); setTimeout(()=>setToast(null),3500); };

  const loadCrops = useCallback(async (p=1) => {
    try {
      const { data } = await farmerCropAPI.getMine({ page:p, limit:20 });
      const d = data.date || data.data || {};
      setCrops(d.crops || []);
      setCropPages(d.pages || 1);
      setTotalCrops(d.total || (d.crops||[]).length);
    } catch {}
  }, []);

  const loadOrders = useCallback(async (p=1) => {
    try {
      const { data } = await orderAPI.getMine({ page:p, limit:20 });
      const d = data.date || data.data || {};
      setOrders(d.orders || []);
      setOrdPages(d.pages || 1);
      setTotalOrders(d.total || 0);
    } catch {}
  }, []);

  const loadRecent = useCallback(async () => {
    try {
      const { data } = await orderAPI.getMine({ page:1, limit:5 });
      const d = data.date || data.data || {};
      setRecent(d.orders || []);
    } catch {}
  }, []);

  const loadComplaints = useCallback(async () => {
    try {
      const { data } = await complaintAPI.getMine();
      setComplaints(data.date || data.data || []);
    } catch {}
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([
        loadCrops(1),
        loadOrders(1),
        loadRecent(),
        loadComplaints(),
        adminMarketAPI.getAll({ limit:100 }).then(r => {
          const d = r.data.date || r.data.data || {};
          setAdminProds(d.products || []);
        }).catch(()=>{}),
      ]);
      setLoading(false);
    };
    init();
  }, [loadCrops, loadOrders, loadRecent, loadComplaints]);

  const deleteCrop = async (id) => {
    if (!window.confirm('Delete this listing?')) return;
    try { await farmerCropAPI.remove(id); loadCrops(cropPage); showMsg('Crop deleted'); }
    catch(e) { showMsg(e.response?.data?.message || 'Failed', 'error'); }
  };

  const deleteComplaint = async (id) => {
    if (!window.confirm('Remove this complaint from your list?')) return;
    try { await complaintAPI.remove(id); loadComplaints(); showMsg('Complaint removed'); }
    catch(e) { showMsg(e.response?.data?.message || 'Failed', 'error'); }
  };

  const handleOrderAction = async (orderId, action) => {
    try {
      if (action === 'accept') await orderAPI.accept(orderId);
      else await orderAPI.reject(orderId);
      loadOrders(ordPage); loadRecent();
    } catch(e) { showMsg(e.response?.data?.message || 'Action failed', 'error'); }
  };

  const submitComplaint = async () => {
    if (!compSubject.trim() || !compDetails.trim()) return showMsg('Please fill in all fields', 'error');
    setCompSubmitting(true);
    try {
      await complaintAPI.submit({ subject: compSubject, details: compDetails });
      showMsg('Complaint submitted.');
      setCompSubject(''); setCompDetails(''); setShowCompForm(false);
      loadComplaints();
    } catch(e) { showMsg(e.response?.data?.message || 'Failed to submit', 'error'); }
    setCompSubmitting(false);
  };

  if (loading) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:300}}>
      <span className="spinner" style={{width:36,height:36}} />
    </div>
  );

  const activeCrops = crops.filter(c => c.status === 'available').length;
  const completedOrders = orders.filter(o => o.status === 'completed').length;

  // Pagination for complaints
  const pagedComplaints = complaints.slice((compPage-1)*COMP_PER_PAGE, compPage*COMP_PER_PAGE);
  const compPages = Math.max(1, Math.ceil(complaints.length / COMP_PER_PAGE));

  // Quick nav cards
  const navCards = [
    { label: isAr?'طلباتي':'My Orders', sub: isAr?'عرض كل طلباتي':'View all your orders', color:'#4caf50', to:'/dashboard/orders',
      icon: <svg viewBox="0 0 24 24" fill="none" stroke="#4caf50" strokeWidth="2" style={{width:26,height:26}}><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg> },
    { label: isAr?'السوق الرسمي':'Official Market', sub: isAr?'عرض المنتجات الرسمية':'View official products', color:'#ab47bc', to:'/dashboard/official-market',
      icon: <svg viewBox="0 0 24 24" fill="none" stroke="#ab47bc" strokeWidth="2" style={{width:26,height:26}}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
    { label: isAr?'الرسائل':'Chat', sub: isAr?'تحدث مع التجار':'Chat with traders', color:'#26c6da', to:'/dashboard/messages',
      icon: <svg viewBox="0 0 24 24" fill="none" stroke="#26c6da" strokeWidth="2" style={{width:26,height:26}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> },
  ];

  return (
    <div>
      {toast && <Toast msg={toast.msg} type={toast.type} />}

      {/* Modals */}
      {addStockCrop && <AddStockModal crop={addStockCrop} onClose={() => setAddStockCrop(null)} onDone={() => { setAddStockCrop(null); loadCrops(cropPage); }} />}
      {editCrop     && <EditCropModal  crop={editCrop}     onClose={() => setEditCrop(null)}     onDone={() => { setEditCrop(null);     loadCrops(cropPage); }} />}
      {detailCrop   && (
        <CropDetailModal
          crop={detailCrop}
          onClose={() => setDetailCrop(null)}
          onEdit={() => setEditCrop(detailCrop)}
          onDelete={() => { setDetailCrop(null); deleteCrop(detailCrop._id); }}
          onAddStock={() => setAddStockCrop(detailCrop)}
        />
      )}

      {/* Welcome */}
      <div style={{marginBottom:24}}>
        <div style={{fontWeight:800,fontSize:22}}>
          {isAr ? `مرحباً، ${user?.userName?.split(' ')[0]||'مزارع'}` : `Welcome, ${user?.userName?.split(' ')[0]||'Farmer'}`}
        </div>
        <div style={{color:'var(--text-3)',fontSize:14,marginTop:4}}>
          {isAr ? 'إدارة محاصيلك وطلباتك الواردة' : 'Manage your crops and incoming orders'}
        </div>
      </div>

      {/* ── Statistics Cards (clickable) ────────────────────── */}
      <div className="stats-grid" style={{marginBottom:28}}>
        {[
          { label:isAr?'إجمالي المحاصيل':'Total Crops', value:totalCrops, color:'green', to:null,
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:18,height:18}}><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg> },
          { label:isAr?'المحاصيل النشطة':'Active Crops', value:activeCrops, color:'blue', to:null,
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:18,height:18}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
          { label:isAr?'إجمالي الطلبات':'Total Orders', value:totalOrders, color:'orange', to:'/dashboard/orders',
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:18,height:18}}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg> },
          { label:isAr?'الطلبات المكتملة':'Completed Orders', value:completedOrders, color:'green', to:'/dashboard/orders',
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" style={{width:18,height:18}}><polyline points="20 6 9 17 4 12"/></svg> },
        ].map(card => (
          <div
            key={card.label}
            className="stat-card"
            style={{cursor:card.to?'pointer':'default'}}
            onClick={() => card.to && (window.location.href = card.to)}
            title={card.to ? `Go to ${card.label}` : undefined}
          >
            <div>
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{card.value}</div>
            </div>
            <div className={`stat-icon ${card.color}`}>{card.icon}</div>
          </div>
        ))}
      </div>

      {/* ── Quick Nav Cards ─────────────────────────────────── */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:28}}>
        {navCards.map(card => (
          <div
            key={card.to}
            className="card"
            style={{cursor:'pointer',borderLeft:`3px solid ${card.color}`,padding:'16px 20px',display:'flex',alignItems:'center',gap:14,transition:'transform .15s,box-shadow .15s'}}
            onClick={() => window.location.href = card.to}
            onMouseEnter={e => { e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 6px 20px rgba(0,0,0,.12)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow=''; }}
          >
            <div style={{flexShrink:0}}>{card.icon}</div>
            <div>
              <div style={{fontWeight:700,fontSize:14}}>{card.label}</div>
              <div style={{fontSize:12,color:'var(--text-3)',marginTop:2}}>{card.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Recent Orders ───────────────────────────────────── */}
      <div className="table-container" style={{marginBottom:24}}>
        <div className="table-header">
          <div className="table-title">{isAr?'الطلبات الأخيرة':'Recent Orders'}</div>
          <button className="btn btn-ghost btn-sm" onClick={() => window.location.href='/dashboard/orders'}>View All →</button>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>{isAr?'المشتري':'Buyer'}</th>
              <th>{isAr?'المحصول':'Crop'}</th>
              <th>{isAr?'الكمية':'Qty'}</th>
              <th>{isAr?'المبلغ':'Amount'}</th>
              <th>{isAr?'الحالة':'Status'}</th>
              <th>{isAr?'التاريخ':'Date'}</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.length === 0 ? (
              <tr><td colSpan={7} style={{textAlign:'center',padding:24,color:'var(--text-3)'}}>No recent orders</td></tr>
            ) : recentOrders.map(o => {
              const buyerName = o.buyer?.userName || o.buyerNameSnapshot || '—';
              const buyerDeleted = o.buyerDeleted || (!o.buyer && o.buyerNameSnapshot);
              return (
                <tr key={o._id}>
                  <td style={{fontSize:11,fontFamily:'monospace'}}>{String(o._id).slice(-8)}</td>
                  <td>
                    {buyerName}
                    {buyerDeleted && <span style={{fontSize:10,color:'#ef4444',marginLeft:4}}>(Deleted)</span>}
                  </td>
                  <td><CropCell order={o} /></td>
                  <td>{o.quantity} kg</td>
                  <td style={{color:'var(--accent-bright)',fontWeight:600}}>{o.totalPrice} EGP</td>
                  <td><span className={`badge ${statusClass(o.status)}`}>{o.status}</span></td>
                  <td style={{fontSize:12}}>{o.createdAt?.slice(0,10)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── My Crops ────────────────────────────────────────── */}
      <div className="table-container" style={{marginBottom:24}}>
        <div className="table-header">
          <div className="table-title">{isAr?'محاصيلي':'My Crops'}</div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNew(v => !v)}>
            <PlusIcon /> {isAr ? 'قائمة جديدة' : 'New Listing'}
          </button>
        </div>

        {showNew && (
          <NewListingForm
            adminProducts={adminProds}
            onDone={() => { setShowNew(false); loadCrops(1); setCropPage(1); }}
            onCancel={() => setShowNew(false)}
          />
        )}

        <table>
          <thead>
            <tr>
              <th>{isAr?'المنتج':'Crop'}</th>
              <th>{isAr?'الكمية':'Qty'}</th>
              <th>{isAr?'السعر':'Price'}</th>
              <th>{isAr?'التقييم':'Rating'}</th>
              <th>{isAr?'الطلبات':'Orders'}</th>
              <th>{isAr?'الحالة':'Status'}</th>
              <th>{isAr?'الإجراءات':'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            {crops.length === 0 ? (
              <tr><td colSpan={7} style={{textAlign:'center',padding:32,color:'var(--text-3)'}}>
                {isAr?'لا توجد قوائم بعد':'No listings yet. Add your first crop!'}
              </td></tr>
            ) : crops.map((c,i) => (
              <tr key={c._id||i} style={{cursor:'pointer'}} onClick={() => setDetailCrop(c)}>
                <td>
                  <div style={{fontWeight:600}}>{c.name}</div>
                  {c.priceTiers?.length>1 && (
                    <div style={{fontSize:11,color:'var(--accent)',marginTop:2}}>Dual-price listing</div>
                  )}
                  {c.governorate && <div style={{fontSize:11,color:'var(--text-3)'}}>{c.governorate}</div>}
                </td>
                <td>{c.quantity} {c.unit}</td>
                <td>
                  {c.priceTiers?.length>1 ? (
                    <div>
                      <div style={{color:'var(--accent-bright)',fontSize:12}}>Tier 1: {c.priceTiers[0].pricePerUnit} EGP</div>
                      <div style={{color:'#f9a825',fontSize:12}}>Tier 2: {c.priceTiers[1].pricePerUnit} EGP</div>
                    </div>
                  ) : (
                    <span style={{color:'var(--accent-bright)',fontWeight:600}}>{c.pricePerUnit} EGP/{c.unit}</span>
                  )}
                </td>
                <td>
                  {c.averageRating>0 ? (
                    <span style={{display:'flex',alignItems:'center',gap:3}}>
                      <StarIcon filled size={12} />{c.averageRating.toFixed(1)}
                      <span style={{fontSize:11,color:'var(--text-3)'}}> ({c.reviewCount})</span>
                    </span>
                  ) : <span style={{color:'var(--text-4)',fontSize:12}}>—</span>}
                </td>
                <td>{c.totalOrders||0}</td>
                <td><span className={`badge ${statusClass(c.status)}`}>{c.status?.replace('_',' ')}</span></td>
                <td onClick={e => e.stopPropagation()} style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  <button className="action-btn" title="Edit" onClick={() => setEditCrop(c)}><EditIcon /></button>
                  <button className="action-btn" title="Add Stock" onClick={() => setAddStockCrop(c)} style={{color:'var(--accent)'}}><PlusIcon /></button>
                  <button className="action-btn danger" title="Delete" onClick={() => deleteCrop(c._id)}><TrashIcon /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={cropPage} pages={cropPages} onChange={p => { setCropPage(p); loadCrops(p); }} />
      </div>

      {/* ── Orders Table (full, with multi-crop support) ────── */}
      <div className="table-container" style={{marginBottom:24}}>
        <div className="table-header">
          <div className="table-title">{isAr?'الطلبات الواردة':'Orders'}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>{isAr?'التاجر':'Trader'}</th>
              <th>{isAr?'المحصول':'Crop'}</th>
              <th>{isAr?'الكمية':'Qty'}</th>
              <th>{isAr?'المبلغ':'Amount'}</th>
              <th>{isAr?'طريقة الدفع':'Method'}</th>
              <th>{isAr?'الحالة':'Status'}</th>
              <th>{isAr?'التاريخ':'Date'}</th>
              <th>{isAr?'الإجراء':'Action'}</th>
            </tr>
          </thead>
          <tbody>
            {orders.length===0 ? (
              <tr><td colSpan={9} style={{textAlign:'center',padding:32,color:'var(--text-3)'}}>
                {isAr?'لا توجد طلبات بعد':'No orders yet'}
              </td></tr>
            ) : orders.map((o,i) => {
              const buyerName = o.buyer?.userName || o.buyerNameSnapshot || '—';
              const buyerDeleted = o.buyerDeleted || (!o.buyer && o.buyerNameSnapshot);
              return (
                <tr key={o._id||i}>
                  <td style={{fontSize:11,fontFamily:'monospace'}}>{String(o._id).slice(-8)}</td>
                  <td>
                    {buyerName}
                    {buyerDeleted && <span className="badge badge-danger" style={{marginLeft:4,fontSize:10}}>Deleted</span>}
                  </td>
                  <td><CropCell order={o} /></td>
                  <td>{o.quantity} kg</td>
                  <td style={{color:'var(--accent-bright)',fontWeight:600}}>{o.totalPrice} EGP</td>
                  <td><span className="badge badge-neutral">{o.paymentMethod}</span></td>
                  <td><span className={`badge ${statusClass(o.status)}`}>{o.status}</span></td>
                  <td style={{fontSize:12}}>{o.createdAt?.slice(0,10)}</td>
                  <td>
                    {o.status==='pending' && (
                      <>
                        <button className="action-btn" style={{color:'var(--success)'}} title="Accept" onClick={() => handleOrderAction(o._id,'accept')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:14,height:14}}><polyline points="20 6 9 17 4 12"/></svg></button>
                        <button className="action-btn danger" title="Reject" onClick={() => handleOrderAction(o._id,'reject')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:14,height:14}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Pagination page={ordPage} pages={ordPages} onChange={p => { setOrdPage(p); loadOrders(p); }} />
      </div>

      {/* ── Complaints ──────────────────────────────────────── */}
      <div className="table-container" style={{marginBottom:24}}>
        <div className="table-header">
          <div className="table-title">{isAr?'الشكاوى':'Complaints'}</div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCompForm(v=>!v)}>
            <PlusIcon /> {isAr?'شكوى جديدة':'New Complaint'}
          </button>
        </div>

        {showCompForm && (
          <div style={{padding:'20px',borderBottom:'1px solid var(--border)',background:'rgba(239,68,68,.04)'}}>
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <input className="form-input" value={compSubject} onChange={e=>setCompSubject(e.target.value)} placeholder="Brief subject..." />
            </div>
            <div className="form-group">
              <label className="form-label">Details *</label>
              <textarea className="form-input" rows={3} value={compDetails} onChange={e=>setCompDetails(e.target.value)} style={{resize:'vertical'}} placeholder="Describe your issue..." />
            </div>
            <div style={{display:'flex',gap:10,marginTop:8}}>
              <button className="btn btn-primary btn-sm" onClick={submitComplaint} disabled={compSubmitting}>{compSubmitting?'Submitting…':'Submit'}</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCompForm(false)}>Cancel</button>
            </div>
          </div>
        )}

        <table>
          <thead>
            <tr>
              <th>{isAr?'الموضوع':'Subject'}</th>
              <th>{isAr?'الحالة':'Status'}</th>
              <th>{isAr?'رد الإدارة':'Admin Reply'}</th>
              <th>{isAr?'التاريخ':'Date'}</th>
              <th>{isAr?'حذف':'Delete'}</th>
            </tr>
          </thead>
          <tbody>
            {pagedComplaints.length===0 ? (
              <tr><td colSpan={5} style={{textAlign:'center',padding:24,color:'var(--text-3)'}}>No complaints submitted yet</td></tr>
            ) : pagedComplaints.map(c => (
              <tr key={c._id}>
                <td style={{maxWidth:220}}>
                  <div style={{fontWeight:600,fontSize:13}}>{c.subject}</div>
                  <div style={{fontSize:11,color:'var(--text-3)',marginTop:2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:200}}>{c.details}</div>
                </td>
                <td>
                  <span className={`badge ${c.status==='open'?'badge-warning':c.status==='reviewed'?'badge-info':'badge-success'}`}>
                    {c.status}
                  </span>
                </td>
                <td style={{maxWidth:200,fontSize:12}}>
                  {c.adminReply
                    ? <span style={{color:'var(--accent)',fontStyle:'italic'}}>{c.adminReply.slice(0,80)}{c.adminReply.length>80?'…':''}</span>
                    : <span style={{color:'var(--text-4)'}}>—</span>}
                </td>
                <td style={{fontSize:12}}>{c.createdAt?.slice(0,10)}</td>
                <td>
                  <button
                    className="action-btn danger"
                    title="Remove from my list"
                    onClick={() => deleteComplaint(c._id)}
                  ><TrashIcon /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={compPage} pages={compPages} onChange={setCompPage} />
      </div>
    </div>
  );
}
