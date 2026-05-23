import React, { useState, useEffect, useCallback, useRef } from "react";
import { adminAPI } from "../../services/api";

const SearchIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const DotsIcon   = () => <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>;
const PrintIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>;
const BASE = process.env.REACT_APP_API_URL || "http://localhost:3000";
const authHeader = () => ({ "Content-Type": "application/json", "auth": `${localStorage.getItem("gt_prefix")||"Admin"} ${localStorage.getItem("gt_token")}` });

const STATUS_COLORS = { pending:"badge-warning", accepted:"badge-info", rejected:"badge-danger", completed:"badge-success", cancelled:"badge-neutral", refunded:"badge-danger" };

function printOrder(order) {
  const html = `<!DOCTYPE html><html><head><title>Order</title><style>body{font-family:Arial;max-width:600px;margin:40px auto}table{width:100%;border-collapse:collapse}td{padding:10px 12px;border-bottom:1px solid #eee}td:first-child{font-weight:600;color:#555;width:40%}</style></head><body>
  <h2>Order #${order._id?.slice(-8).toUpperCase()}</h2>
  <table>
    <tr><td>Buyer</td><td>${order.buyer?.userName} (${order.buyer?.email})</td></tr>
    <tr><td>Seller</td><td>${order.seller?.userName} (${order.seller?.email})</td></tr>
    <tr><td>Crop</td><td>${order.cropNameSnapshot||order.farmerCrop?.name||"—"}</td></tr>
    <tr><td>Quantity</td><td>${order.quantity} ${order.cropUnitSnapshot||order.farmerCrop?.unit||""}</td></tr>
    <tr><td>Total Price</td><td>EGP ${order.totalPrice?.toLocaleString()}</td></tr>
    <tr><td>Commission</td><td>EGP ${order.adminCommission?.toLocaleString()||0}</td></tr>
    <tr><td>Net to Farmer</td><td>EGP ${order.netToFarmer?.toLocaleString()||0}</td></tr>
    <tr><td>Payment Method</td><td>${order.paymentMethod}</td></tr>
    <tr><td>Status</td><td>${order.status}</td></tr>
    <tr><td>Date</td><td>${new Date(order.createdAt).toLocaleString()}</td></tr>
    ${order.deliveryAddress?.street ? `<tr><td>Delivery</td><td>${order.deliveryAddress.street}, ${order.deliveryAddress.city}</td></tr>` : ""}
    ${order.driverName ? `<tr><td>Driver</td><td>${order.driverName}</td></tr>` : ""}
    ${order.vehiclePlate ? `<tr><td>Vehicle</td><td>${order.vehiclePlate}</td></tr>` : ""}
  </table></body></html>`;
  const w = window.open("","_blank","width=700,height=800");
  w.document.write(html); w.document.close(); w.focus();
  setTimeout(() => w.print(), 500);
}

/* 3-dots Dropdown Menu */
function ActionMenu({ order, onView, onUpdateStatus, onCancel, onRefund }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const item = (label, onClick, color) => (
    <button onClick={() => { onClick(); setOpen(false); }} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"9px 14px",background:"none",border:"none",cursor:"pointer",fontSize:13,color:color||"var(--text-1)",textAlign:"left"}}
      onMouseEnter={e=>e.currentTarget.style.background="var(--bg-hover)"}
      onMouseLeave={e=>e.currentTarget.style.background="none"}>
      {label}
    </button>
  );

  return (
    <div ref={ref} style={{position:"relative"}}>
      <button onClick={() => setOpen(v=>!v)} style={{background:"none",border:"1px solid var(--border)",borderRadius:6,padding:"4px 8px",cursor:"pointer",color:"var(--text-1)"}}>
        <span style={{width:16,height:16,display:"flex"}}><DotsIcon /></span>
      </button>
      {open && (
        <div style={{position:"absolute",right:0,top:"calc(100% + 4px)",zIndex:600,background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:10,boxShadow:"0 8px 24px rgba(0,0,0,.18)",minWidth:180,overflow:"hidden",padding:"4px 0"}}>
          {item("View Details", onView)}
          {item("Print Receipt", () => printOrder(order))}
          <div style={{height:1,background:"var(--border)",margin:"4px 0"}} />
          {item("Update Status", onUpdateStatus)}
          {!["cancelled","refunded"].includes(order.status) && item("Cancel Order", onCancel, "#ef4444")}
          {["completed","accepted"].includes(order.status) && item("Refund Order", onRefund, "#f59e0b")}
        </div>
      )}
    </div>
  );
}

export default function OrdersAdminPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getOrders({ page, limit: 20, status });
      const d = data.date || data.data || {};
      setOrders(d.orders || []);
      setTotal(d.total || 0);
      setPages(d.pages || 1);
    } catch {}
    setLoading(false);
  }, [page, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status]);

  const updateStatus = async () => {
    if (!newStatus || !selected) return;
    setActionLoading(true);
    try {
      const r = await fetch(`${BASE}/admin/orders/${selected._id}/status`, {
        method: "PATCH", headers: authHeader(),
        body: JSON.stringify({ status: newStatus }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      const updated = d.date || d.data;
      setOrders(os => os.map(o => o._id === selected._id ? updated : o));
      setSelected(updated);
      setShowStatusModal(false);
      setNewStatus("");
      showToast("Order status updated");
    } catch(e) { showToast(e.message||"Failed","error"); }
    setActionLoading(false);
  };

  const cancelOrder = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      const r = await fetch(`${BASE}/admin/orders/${selected._id}/cancel`, {
        method: "POST", headers: authHeader(),
        body: JSON.stringify({ reason: cancelReason }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      const updated = d.date || d.data;
      setOrders(os => os.map(o => o._id === selected._id ? {...o, status:"cancelled"} : o));
      if (selected) setSelected(s => ({...s, status:"cancelled"}));
      setShowCancelModal(false);
      setCancelReason("");
      showToast("Order cancelled");
    } catch(e) { showToast(e.message||"Failed","error"); }
    setActionLoading(false);
  };

  const refundOrder = async (ord) => {
    if (!window.confirm("Issue refund for this order?")) return;
    try {
      const { data } = await adminAPI.refundOrder ? adminAPI.refundOrder(ord._id) :
        await fetch(`${BASE}/admin/orders/${ord._id}/refund`,{method:"POST",headers:authHeader(),body:"{}"}).then(r=>r.json());
      setOrders(os => os.map(o => o._id === ord._id ? {...o, status:"refunded"} : o));
      showToast("Refund issued");
    } catch(e) { showToast(e.message||"Failed","error"); }
  };

  return (
    <div className="fade-up">
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header" style={{marginBottom:16}}>
        <div className="section-title">Orders Management ({total})</div>
      </div>

      <div className="filter-bar" style={{marginBottom:16}}>
        <div className="search-bar" style={{flex:1, maxWidth:320}}>
          <SearchIcon />
          <input
            placeholder="Search by Buyer, Seller or Crop..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="">All Status</option>
          {["pending","accepted","rejected","completed","cancelled","refunded"].map(s=><option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {(() => { const q = search.trim().toLowerCase(); window._adminOrdersFiltered = q ? orders.filter(o =>
        (o.buyer?.userName||o.buyerNameSnapshot||"").toLowerCase().includes(q) ||
        (o.seller?.userName||o.sellerNameSnapshot||"").toLowerCase().includes(q) ||
        (o.cropNameSnapshot||o.farmerCrop?.name||"").toLowerCase().includes(q) ||
        (o.items||[]).some(i => (i.cropNameSnapshot||"").toLowerCase().includes(q))
      ) : orders; return null; })()}
      <div className="card">
        <div className="table-wrap">
          {loading
            ? <div style={{textAlign:"center",padding:40}}><span className="spinner" style={{width:28,height:28,margin:"0 auto"}} /></div>
            : <table>
                <thead>
                  <tr>
                    <th>Buyer</th><th>Seller</th><th>Crop</th><th>Qty</th>
                    <th>Total</th><th>Method</th><th>Status</th>
                    <th style={{textAlign:"center"}}>Receipt</th>
                    <th>Date</th>
                    <th style={{textAlign:"center"}}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(window._adminOrdersFiltered||orders).map(o => (
                    <tr key={o._id}>
                      <td style={{fontWeight:600}}>
                        {o.buyer?.userName || o.buyerNameSnapshot || "—"}
                        {o.buyerDeleted && <span style={{fontSize:10,color:"#ef4444",marginLeft:4,fontWeight:400}}>(Deleted)</span>}
                      </td>
                      <td>
                        {o.seller?.userName || o.sellerNameSnapshot || "—"}
                        {o.sellerDeleted && <span style={{fontSize:10,color:"#ef4444",marginLeft:4,fontWeight:400}}>(Deleted)</span>}
                      </td>
                      <td>
                        {o.cropNameSnapshot || o.farmerCrop?.name || "—"}
                        {o.productDeleted && <span style={{fontSize:10,color:"#ef4444",marginLeft:4,fontWeight:400}}>(No Longer Available)</span>}
                      </td>
                      <td>{o.quantity}</td>
                      <td style={{color:"var(--accent)",fontWeight:700}}>EGP {o.totalPrice?.toLocaleString()}</td>
                      <td><span className={`badge ${o.paymentMethod==="visa"?"badge-info":"badge-neutral"}`}>{o.paymentMethod}</span></td>
                      <td><span className={`badge ${STATUS_COLORS[o.status]||"badge-neutral"}`}>{o.status}</span></td>
                      <td style={{textAlign:"center"}}>
                        {o.status === "completed" ? (
                          o.deliveryReceivedConfirmed ? (
                            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                              <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#dcfce7",color:"#15803d",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:11,height:11}}><polyline points="20 6 9 17 4 12"/></svg>
                                Received
                              </span>
                              {o.deliveryConfirmedAt && <span style={{fontSize:10,color:"var(--text-4)"}}>{new Date(o.deliveryConfirmedAt).toLocaleDateString()}</span>}
                            </div>
                          ) : (
                            <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#fef9c3",color:"#854d0e",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                              Confirm Receipt
                            </span>
                          )
                        ) : o.status === "accepted" ? (
                          <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#dbeafe",color:"#1e40af",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><polyline points="20 6 9 17 4 12"/></svg>
                            Preparing Order
                          </span>
                        ) : o.status === "rejected" ? (
                          <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#fee2e2",color:"#991b1b",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            Order Rejected
                          </span>
                        ) : o.status === "cancelled" ? (
                          <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#f3f4f6",color:"#374151",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                            Order Cancelled
                          </span>
                        ) : o.status === "refunded" ? (
                          <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#fee2e2",color:"#991b1b",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            Transaction Cancelled
                          </span>
                        ) : o.status === "pending" ? (
                          <span style={{display:"inline-flex",alignItems:"center",gap:4,background:"#fef3c7",color:"#92400e",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:11,height:11}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                            Waiting Approval
                          </span>
                        ) : (
                          <span style={{color:"var(--text-4)",fontSize:13}}>—</span>
                        )}
                      </td>
                      <td style={{color:"var(--text-3)",fontSize:12}}>{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td style={{textAlign:"center"}}>
                        <ActionMenu
                          order={o}
                          onView={() => setSelected(o)}
                          onUpdateStatus={() => { setSelected(o); setNewStatus(o.status); setShowStatusModal(true); }}
                          onCancel={() => { setSelected(o); setCancelReason(""); setShowCancelModal(true); }}
                          onRefund={() => refundOrder(o)}
                        />
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr><td colSpan={9} style={{textAlign:"center",padding:32,color:"var(--text-3)"}}>No orders found</td></tr>
                  )}
                </tbody>
              </table>
          }
        </div>
        {pages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page===1} onClick={()=>setPage(p=>p-1)}>‹</button>
            {[...Array(Math.min(pages,7))].map((_,i)=><button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={()=>setPage(i+1)}>{i+1}</button>)}
            <button className="page-btn" disabled={page===pages} onClick={()=>setPage(p=>p+1)}>›</button>
          </div>
        )}
      </div>

      {/* View Details Modal */}
      {selected && !showStatusModal && !showCancelModal && (
        <div className="modal-overlay" onClick={()=>setSelected(null)}>
          <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:560}}>
            <div className="modal-header">
              <div className="modal-title">Order Details — #{selected._id?.slice(-8).toUpperCase()}</div>
              <div style={{display:"flex",gap:8}}>
                <button className="btn btn-ghost btn-sm" onClick={()=>printOrder(selected)} style={{display:"flex",alignItems:"center",gap:4}}>
                  <span style={{width:14,height:14,display:"flex"}}><PrintIcon /></span> Print
                </button>
                <button className="btn btn-ghost btn-sm" onClick={()=>setSelected(null)}>×</button>
              </div>
            </div>

            {/* Buyer & Seller */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
              <div style={{background:"var(--bg-2)",borderRadius:10,padding:"12px 14px",border:"1px solid var(--border)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--text-3)",marginBottom:6,textTransform:"uppercase"}}>Buyer (Trader)</div>
                <div style={{fontWeight:600}}>{selected.buyer?.userName}</div>
                <div style={{fontSize:12,color:"var(--text-3)"}}>{selected.buyer?.email}</div>
              </div>
              <div style={{background:"var(--bg-2)",borderRadius:10,padding:"12px 14px",border:"1px solid var(--border)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--text-3)",marginBottom:6,textTransform:"uppercase"}}>Seller (Farmer)</div>
                <div style={{fontWeight:600}}>{selected.seller?.userName}</div>
                <div style={{fontSize:12,color:"var(--text-3)"}}>{selected.seller?.email}</div>
              </div>
            </div>

            {/* Order Details */}
            {[
              ["Crop/Product", selected.cropNameSnapshot || selected.farmerCrop?.name || "—"],
              ["Quantity", `${selected.quantity} ${selected.cropUnitSnapshot||selected.farmerCrop?.unit||""}`],
              ["Price per Unit", `EGP ${selected.pricePerUnit}`],
              ["Total Amount", `EGP ${selected.totalPrice?.toLocaleString()}`],
              ["Admin Commission (5%)", `EGP ${selected.adminCommission?.toLocaleString()||0}`],
              ["Net to Farmer", `EGP ${selected.netToFarmer?.toLocaleString()||0}`],
              ["Payment Method", selected.paymentMethod?.toUpperCase()],
              ["Payment Status", selected.paymentStatus],
              ["Order Status", selected.status],
              ["Date", new Date(selected.createdAt).toLocaleString()],
            ].map(([k,v]) => (
              <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid var(--border)",fontSize:13}}>
                <span style={{color:"var(--text-3)"}}>{k}</span>
                <span style={{fontWeight:600}}>{v}</span>
              </div>
            ))}

            {/* Delivery Address */}
            {selected.deliveryAddress && (
              <div style={{marginTop:12,background:"var(--bg-2)",borderRadius:8,padding:"10px 14px",border:"1px solid var(--border)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--text-3)",marginBottom:4,textTransform:"uppercase"}}>Delivery Address</div>
                <div style={{fontSize:13}}>{[selected.deliveryAddress.street,selected.deliveryAddress.city,selected.deliveryAddress.governorate].filter(Boolean).join(", ")}</div>
              </div>
            )}

            {/* Shipping Details */}
            {(selected.driverName || selected.vehiclePlate) && (
              <div style={{marginTop:12,background:"rgba(76,175,80,.07)",borderRadius:8,padding:"10px 14px",border:"1px solid rgba(76,175,80,.2)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",marginBottom:8,textTransform:"uppercase"}}>Shipping Details</div>
                {selected.driverName && <div style={{fontSize:13,marginBottom:4}}>Driver: <strong>{selected.driverName}</strong></div>}
                {selected.vehiclePlate && <div style={{fontSize:13,marginBottom:4}}>Vehicle: <strong style={{fontFamily:"monospace"}}>{selected.vehiclePlate}</strong></div>}
                {selected.driverPhone && <div style={{fontSize:13}}>Phone: <a href={`tel:${selected.driverPhone}`} style={{color:"var(--accent)"}}>{selected.driverPhone}</a></div>}
              </div>
            )}

            {/* Refund/Cancel info */}
            {selected.status === "refunded" && selected.refundReason && (
              <div style={{marginTop:12,background:"rgba(239,68,68,.07)",borderRadius:8,padding:"10px 14px",border:"1px solid rgba(239,68,68,.2)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"#ef4444",marginBottom:4}}>REFUND REASON</div>
                <div style={{fontSize:13}}>{selected.refundReason}</div>
              </div>
            )}
            {selected.status === "cancelled" && selected.cancellationReason && (
              <div style={{marginTop:12,background:"rgba(107,114,128,.07)",borderRadius:8,padding:"10px 14px",border:"1px solid var(--border)"}}>
                <div style={{fontSize:11,fontWeight:700,color:"var(--text-3)",marginBottom:4}}>CANCELLATION REASON</div>
                <div style={{fontSize:13}}>{selected.cancellationReason}</div>
              </div>
            )}

            {/* Action buttons */}
            <div style={{display:"flex",gap:10,marginTop:16}}>
              <button className="btn btn-outline" style={{flex:1}} onClick={()=>{ setNewStatus(selected.status); setShowStatusModal(true); }}>Update Status</button>
              {!["cancelled","refunded"].includes(selected.status) && (
                <button className="btn btn-danger" style={{flex:1}} onClick={()=>{ setCancelReason(""); setShowCancelModal(true); }}>Cancel Order</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {showStatusModal && selected && (
        <div className="modal-overlay" onClick={()=>setShowStatusModal(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:380}}>
            <div className="modal-header">
              <div className="modal-title">Update Order Status</div>
              <button className="btn btn-ghost btn-sm" onClick={()=>setShowStatusModal(false)}>×</button>
            </div>
            <div style={{marginBottom:4,fontSize:13,color:"var(--text-3)"}}>Current: <strong>{selected.status}</strong></div>
            <div className="field">
              <label>New Status</label>
              <select value={newStatus} onChange={e=>setNewStatus(e.target.value)}>
                {["pending","accepted","rejected","completed","cancelled","refunded"].map(s=><option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{display:"flex",gap:10,marginTop:12}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={()=>setShowStatusModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{flex:1}} disabled={actionLoading} onClick={updateStatus}>Update</button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {showCancelModal && selected && (
        <div className="modal-overlay" onClick={()=>setShowCancelModal(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:400}}>
            <div className="modal-header">
              <div className="modal-title" style={{color:"#ef4444"}}>Cancel Order</div>
              <button className="btn btn-ghost btn-sm" onClick={()=>setShowCancelModal(false)}>×</button>
            </div>
            <p style={{fontSize:14,color:"var(--text-2)",marginBottom:16}}>
              Cancel order <strong>#{selected._id?.slice(-8).toUpperCase()}</strong>? This will notify both buyer and seller.
            </p>
            <div className="field">
              <label>Cancellation Reason (required)</label>
              <textarea
                value={cancelReason}
                onChange={e=>setCancelReason(e.target.value)}
                placeholder="Enter reason for cancellation…"
                rows={3}
                style={{width:"100%",background:"var(--bg-2)",border:"1px solid var(--border)",borderRadius:8,padding:"10px 12px",color:"var(--text-1)",resize:"vertical"}}
              />
            </div>
            <div style={{display:"flex",gap:10,marginTop:12}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={()=>setShowCancelModal(false)}>Back</button>
              <button className="btn btn-danger" style={{flex:1}} disabled={actionLoading||!cancelReason.trim()} onClick={cancelOrder}>
                {actionLoading ? "Cancelling…" : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
