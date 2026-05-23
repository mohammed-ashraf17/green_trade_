import React, { useState, useEffect, useCallback, useRef } from "react";
import { orderAPI, reviewAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";

const CheckIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>;
const XIcon      = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const SearchIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const StarIcon   = ({filled}) => <svg viewBox="0 0 24 24" width="28" height="28" fill={filled?"#f59e0b":"none"} stroke="#f59e0b" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const TruckIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const RefundIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.51"/></svg>;
const PrintIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>;
const DotsIcon   = () => <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>;

/* 3-dot dropdown for each row */
function RowMenu({ order, user, actionLoading, onView, onPrint, onAccept, onReject, onComplete, onRefund, onConfirmReceipt }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const item = (label, onClick, color) => (
    <button onClick={() => { onClick(); setOpen(false); }}
      style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"8px 14px",background:"none",border:"none",cursor:"pointer",fontSize:13,color:color||"var(--text-1)",textAlign:"left"}}
      onMouseEnter={e=>e.currentTarget.style.background="var(--bg-hover)"}
      onMouseLeave={e=>e.currentTarget.style.background="none"}>
      {label}
    </button>
  );
  return (
    <div ref={ref} style={{position:"relative"}} onClick={e=>e.stopPropagation()}>
      <button onClick={() => setOpen(v=>!v)} style={{background:"none",border:"1px solid var(--border)",borderRadius:6,padding:"4px 8px",cursor:"pointer",color:"var(--text-1)",display:"flex",alignItems:"center"}}>
        <span style={{width:15,height:15}}><DotsIcon /></span>
      </button>
      {open && (
        <div style={{position:"absolute",right:0,top:"calc(100% + 4px)",zIndex:600,background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:10,boxShadow:"0 8px 24px rgba(0,0,0,.18)",minWidth:170,overflow:"hidden",padding:"4px 0"}}>
          {item("View Details", onView)}
          {item("Print Receipt", onPrint)}
          {user?.role==="farmer" && order.status==="pending" && item("Accept", onAccept, "var(--accent)")}
          {user?.role==="farmer" && order.status==="pending" && item("Reject", onReject, "var(--danger)")}
          {user?.role==="farmer" && order.status==="accepted" && item("Mark Complete", onComplete, "var(--accent)")}
          {user?.role==="farmer" && ["completed","accepted"].includes(order.status) && item("Issue Refund", onRefund, "var(--danger)")}
          {user?.role==="trader" && order.status==="completed" && !order.deliveryReceivedConfirmed && item("Confirm Receipt", onConfirmReceipt, "var(--accent)")}
        </div>
      )}
    </div>
  );
}

function printOrder(order) {
  const cropName = order.cropNameSnapshot || order.farmerCrop?.name || order.farmerCrop?.adminProduct?.name || "—";
  const html = `<!DOCTYPE html><html><head><title>Order Receipt</title>
<style>
  body{font-family:Arial,sans-serif;max-width:600px;margin:40px auto;color:#111;font-size:14px}
  h1{font-size:20px;margin-bottom:4px}
  .subtitle{color:#666;margin-bottom:24px;font-size:12px}
  table{width:100%;border-collapse:collapse;margin-top:16px}
  td{padding:10px 12px;border-bottom:1px solid #eee}
  td:first-child{font-weight:600;width:40%;color:#444}
  .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;background:#e8f5e9;color:#2e7d32}
  .total{font-size:16px;font-weight:700;color:#1b5e20}
  .footer{margin-top:32px;font-size:11px;color:#999;text-align:center;border-top:1px solid #eee;padding-top:12px}
  @media print{body{margin:20px}}
</style></head><body>
<h1>Green Trade — Order Receipt</h1>
<div class="subtitle">Printed on ${new Date().toLocaleString()}</div>
<table>
  <tr><td>Order ID</td><td>#${order._id?.slice(-8).toUpperCase()}</td></tr>
  <tr><td>Crop / Product</td><td>${cropName}${order.cropAvailable === false ? " <em style='color:#e53e3e'>(Currently Unavailable)</em>" : ""}</td></tr>
  <tr><td>Quantity</td><td>${order.quantity} ${order.farmerCrop?.unit || order.cropUnitSnapshot || "kg"}</td></tr>
  <tr><td>Price Per Unit</td><td>${order.pricePerUnit ? "EGP " + order.pricePerUnit : "—"}</td></tr>
  <tr><td>Total Amount</td><td class="total">EGP ${order.totalAmount?.toLocaleString() || "—"}</td></tr>
  <tr><td>Status</td><td><span class="badge">${order.status}</span></td></tr>
  <tr><td>Payment Status</td><td>${order.paymentStatus || "—"}</td></tr>
  <tr><td>Buyer</td><td>${order.buyer?.userName || "—"}</td></tr>
  <tr><td>Seller (Farmer)</td><td>${order.seller?.userName || "—"}</td></tr>
  <tr><td>Order Date</td><td>${new Date(order.createdAt).toLocaleString()}</td></tr>
  ${order.deliveryAddress ? `<tr><td>Delivery Address</td><td>${order.deliveryAddress}</td></tr>` : ""}
  ${order.notes ? `<tr><td>Notes</td><td>${order.notes}</td></tr>` : ""}
</table>
<div class="footer">Green Trade Platform &mdash; This is an official order receipt.</div>
</body></html>`;
  const w = window.open("", "_blank", "width=700,height=800");
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 500);
}

const STATUS_COLORS = { pending:"badge-warning", accepted:"badge-info", rejected:"badge-danger", completed:"badge-success", cancelled:"badge-neutral", refunded:"badge-danger" };

function StarRating({ value, onChange, label }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{marginBottom:12}}>
      {label && <div style={{fontSize:13,color:"var(--text-2)",marginBottom:4}}>{label}</div>}
      <div style={{display:"flex",gap:4}}>
        {[1,2,3,4,5].map(n => (
          <div key={n} style={{cursor:"pointer",width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center"}} onMouseEnter={()=>setHover(n)} onMouseLeave={()=>setHover(0)} onClick={()=>onChange(n)}>
            <StarIcon filled={n <= (hover||value)} />
          </div>
        ))}
        {value > 0 && <span style={{marginLeft:6,color:"var(--text-3)",fontSize:13,alignSelf:"center"}}>{value}/5</span>}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const { user } = useAuth();
  const { lang } = useLang();
  const T = TR[lang];
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [deliveryErrors, setDeliveryErrors] = useState({});

  const validateDelivery = () => {
    const errs = {};
    const plateRegex = /^[A-Za-z؀-ۿ]{2,3}[-\s]?\d{4}$/;
    if (!vehiclePlate.trim()) errs.plate = "Required";
    else if (!plateRegex.test(vehiclePlate.trim())) errs.plate = "Format: 2-3 letters + 4 digits (e.g. AB1234)";
    const nameRegex = /^[A-Za-z؀-ۿ\s]{3,}$/;
    if (!driverName.trim()) errs.name = "Required";
    else if (!nameRegex.test(driverName.trim())) errs.name = "Arabic or English letters only, min 3 chars";
    const phoneDigits = driverPhone.replace(/[\s\-]/g, "");
    if (!driverPhone.trim()) errs.phone = "Required";
    else if (!/^\d{11}$/.test(phoneDigits)) errs.phone = "Must be exactly 11 digits";
    setDeliveryErrors(errs);
    return Object.keys(errs).length === 0;
  };
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [showConfirmReceiptModal, setShowConfirmReceiptModal] = useState(false);
  const [confirmReceiptOrder, setConfirmReceiptOrder] = useState(null);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [productRating, setProductRating] = useState(0);
  const [farmerRating, setFarmerRating] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [ratingSuccess, setRatingSuccess] = useState(false);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [checkingReview, setCheckingReview] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type="success") => {
    setToast({msg, type});
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await orderAPI.getMine({ page, limit: 20, status });
      const d = data.date || data.data || {};
      setOrders(d.orders || []);
      setTotal(d.total || 0);
      setPages(d.pages || 1);
    } catch {}
    setLoading(false);
  }, [page, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status]);

  const handleAccept = async (id) => {
    setActionLoading(true);
    try {
      await orderAPI.accept(id);
      setOrders(o => o.map(x => x._id===id ? {...x, status:"accepted"} : x));
      if (selected?._id === id) setSelected(s => ({...s, status:"accepted"}));
      showToast("Order accepted successfully");
    } catch(e) { showToast(e.response?.data?.message||"Failed","error"); }
    setActionLoading(false);
  };

  const handleReject = async (id) => {
    setActionLoading(true);
    try {
      await orderAPI.reject(id);
      setOrders(o => o.map(x => x._id===id ? {...x, status:"rejected"} : x));
      if (selected?._id === id) setSelected(s => ({...s, status:"rejected"}));
      showToast("Order rejected");
    } catch(e) { showToast(e.response?.data?.message||"Failed","error"); }
    setActionLoading(false);
  };

  const handleComplete = async (id) => {
    if (!validateDelivery()) return;
    setActionLoading(true);
    try {
      await orderAPI.complete(id, { vehiclePlate, driverName, driverPhone });
      setOrders(o => o.map(x => x._id===id ? {...x, status:"completed", vehiclePlate, driverName, driverPhone} : x));
      if (selected?._id === id) setSelected(s => ({...s, status:"completed", vehiclePlate, driverName, driverPhone}));
      setVehiclePlate(""); setDriverName(""); setDriverPhone("");
      showToast("Order marked as completed!");
    } catch(e) { showToast(e.response?.data?.message||"Failed","error"); }
    setActionLoading(false);
  };

  const handleConfirmReceipt = async (orderId) => {
    setActionLoading(true);
    try {
      const fd = new FormData();
      await orderAPI.confirmDelivery(orderId, fd);
      setOrders(o => o.map(x => x._id === orderId ? { ...x, deliveryReceivedConfirmed: true } : x));
      setShowConfirmReceiptModal(false);
      setConfirmReceiptOrder(null);
      showToast("تم تأكيد استلام الشحنة بنجاح! / Shipment receipt confirmed!");
    } catch (e) { showToast(e.response?.data?.message || "Failed", "error"); }
    setActionLoading(false);
  };

  const handleRefund = async () => {    if (!selected) return;
    setActionLoading(true);
    try {
      await orderAPI.refund(selected._id, { reason: refundReason });
      setOrders(o => o.map(x => x._id===selected._id ? {...x, status:"refunded"} : x));
      setSelected(s => ({...s, status:"refunded"}));
      setShowRefundModal(false);
      setRefundReason("");
      showToast("Refund issued successfully");
    } catch(e) { showToast(e.response?.data?.message||"Failed","error"); }
    setActionLoading(false);
  };

  const openRatingModal = async () => {
    if (!selected) return;
    setCheckingReview(true);
    setAlreadyReviewed(false);
    try {
      const { data } = await reviewAPI.getByOrder(selected._id);
      if (data?.date?.reviewed || data?.data?.reviewed) {
        setAlreadyReviewed(true);
      }
    } catch { /* not reviewed yet */ }
    setCheckingReview(false);
    setShowRatingModal(true);
  };

  const handleRatingSubmit = async () => {
    if (!selected || (!productRating && !farmerRating)) return;
    setActionLoading(true);
    try {
      await reviewAPI.create({ orderId: selected._id, productRating, farmerRating, comment: ratingComment });
      setRatingSuccess(true);
      showToast("Rating submitted! Thank you.");
      setTimeout(() => { setShowRatingModal(false); setRatingSuccess(false); setProductRating(0); setFarmerRating(0); setRatingComment(""); setAlreadyReviewed(false); }, 1500);
    } catch(e) {
      if (e.response?.status === 409) {
        setAlreadyReviewed(true);
      } else {
        showToast(e.response?.data?.message||"Failed","error");
      }
    }
    setActionLoading(false);
  };

  const filteredOrders = search
    ? orders.filter(o =>
        o.farmerCrop?.name?.toLowerCase().includes(search.toLowerCase()) ||
        o.buyer?.userName?.toLowerCase().includes(search.toLowerCase()) ||
        o.seller?.userName?.toLowerCase().includes(search.toLowerCase()))
    : orders;

  return (
    <div className="fade-up">
      {/* Toast */}
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.3)",animation:"fadeIn .2s"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header"><div className="section-title">{T.orders} ({total})</div></div>

      <div className="filter-bar">
        <div className="search-bar" style={{flex:1,maxWidth:320}}>
          <SearchIcon />
          <input placeholder="Search by crop or user…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          {["pending","accepted","rejected","completed","cancelled","refunded"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{textAlign:"center",padding:40}}><span className="spinner" style={{width:28,height:28,margin:"0 auto"}} /></div>
          ) : (
            <table>
              <thead><tr>
                <th>{user?.role==="farmer" ? "Buyer" : "Farmer"}</th>
                <th>Crop</th><th>Qty</th><th>Total</th>
                {user?.role==="farmer" && <><th>Commission</th><th>Net to You</th></>}
                <th>Delivery Info</th><th>Method</th><th>Status</th>
                <th style={{textAlign:"center"}}>Receipt</th>
                <th>Date</th>
                <th style={{textAlign:"center"}}>Action</th>
              </tr></thead>
              <tbody>
                {filteredOrders.map(o => (
                  <tr key={o._id} onClick={() => setSelected(o)} style={{cursor:"pointer"}}>
                    <td style={{fontWeight:600}}>
                      {user?.role==="farmer"
                        ? (o.buyer?.userName || o.buyerNameSnapshot || "—")
                        : (o.seller?.userName || o.sellerNameSnapshot || "—")}
                      {((user?.role==="farmer" && (o.buyerDeleted || (!o.buyer && o.buyerNameSnapshot))) ||
                        (user?.role==="trader" && (o.sellerDeleted || (!o.seller && o.sellerNameSnapshot)))) && (
                        <span style={{fontSize:10,color:"#ef4444",marginLeft:4}}>(Deleted)</span>
                      )}
                    </td>
                    <td>
                      {/* Multi-item order: show all crop names */}
                      {o.items && o.items.length > 0 ? (
                        <div style={{display:"flex",flexDirection:"column",gap:2}}>
                          {o.items.map((item, idx) => (
                            <span key={idx} style={{fontSize:12}}>
                              {item.cropNameSnapshot || "—"}
                              {item.productDeleted && (
                                <span style={{fontSize:10,color:"#ef4444",marginLeft:4}}>(Deleted)</span>
                              )}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <>
                          {o.farmerCrop?.name || o.cropNameSnapshot || "—"}
                          {!o.farmerCrop && o.cropNameSnapshot && o.productDeleted && (
                            <div style={{fontSize:10,color:"#ef4444"}}>No Longer Available</div>
                          )}
                        </>
                      )}
                    </td>
                    <td>{o.quantity} {o.farmerCrop?.unit}</td>
                    <td style={{color:"var(--accent)",fontWeight:700}}>EGP {o.totalPrice?.toLocaleString()}</td>
                    {user?.role==="farmer" && <><td style={{color:"#ef4444",fontSize:12}}>-EGP {o.adminCommission?.toLocaleString() || 0}</td>
                    <td style={{color:"#22c55e",fontWeight:600}}>EGP {o.netToFarmer?.toLocaleString() || (o.totalPrice - (o.adminCommission||0))}</td></>}
                    <td style={{fontSize:12}}>{o.vehiclePlate || o.driverName ? <span style={{color:"var(--success)",fontWeight:600,fontSize:11}}>View in details</span> : <span style={{color:"var(--text-4)",fontSize:11}}>—</span>}</td>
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
                    <td onClick={e => e.stopPropagation()}>
                      <RowMenu
                        order={o}
                        user={user}
                        actionLoading={actionLoading}
                        onView={() => setSelected(o)}
                        onPrint={() => printOrder(o)}
                        onAccept={() => handleAccept(o._id)}
                        onReject={() => handleReject(o._id)}
                        onComplete={() => setSelected(o)}
                        onRefund={() => { setSelected(o); setShowRefundModal(true); }}
                        onConfirmReceipt={() => { setConfirmReceiptOrder(o); setShowConfirmReceiptModal(true); }}
                      />
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr><td colSpan={11} style={{textAlign:"center",padding:32,color:"var(--text-3)"}}>{T.noOrders}</td></tr>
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

      {/* Order Detail Modal */}
      {selected && !showRefundModal && !showRatingModal && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:520}}>
            <div className="modal-header">
              <div className="modal-title">Order Details</div>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <button className="btn btn-ghost btn-sm" onClick={() => printOrder(selected)} title="Print Receipt" style={{display:"flex",alignItems:"center",gap:6}}>
                  <PrintIcon /> Print
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>×</button>
              </div>
            </div>

            {/* Commission Breakdown — Farmer only */}
            {user?.role === "farmer" && <div style={{background:"var(--bg-2)",borderRadius:10,padding:"12px 16px",marginBottom:16,border:"1px solid var(--border)"}}>
              <div style={{fontSize:12,color:"var(--text-3)",marginBottom:8,fontWeight:600,textTransform:"uppercase",letterSpacing:1}}>Commission Breakdown</div>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{color:"var(--text-2)"}}>Total Order</span>
                <span style={{fontWeight:700}}>EGP {selected.totalPrice?.toLocaleString()}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{color:"var(--text-2)"}}>Platform Commission (5%)</span>
                <span style={{color:"#ef4444",fontWeight:600}}>- EGP {selected.adminCommission?.toLocaleString() || Math.round(selected.totalPrice * 0.05)}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",borderTop:"1px solid var(--border)",paddingTop:8,marginTop:4}}>
                <span style={{fontWeight:600}}>Net to Farmer</span>
                <span style={{color:"#22c55e",fontWeight:700,fontSize:16}}>EGP {(selected.netToFarmer || (selected.totalPrice - (selected.adminCommission || Math.round(selected.totalPrice*0.05))))?.toLocaleString()}</span>
              </div>
            </div>}

            {/* Order Info */}
            {[
              ["Crop", (selected.farmerCrop?.name || selected.cropNameSnapshot || "—") + (!selected.farmerCrop && selected.cropNameSnapshot ? " (Removed from marketplace)" : "")],
              ["Buyer", `${selected.buyer?.userName} (${selected.buyer?.email})`],
              ["Farmer", `${selected.seller?.userName} (${selected.seller?.email})`],
              ["Quantity", `${selected.quantity} ${selected.farmerCrop?.unit}`],
              ["Payment Method", selected.paymentMethod?.toUpperCase()],
              ["Payment Status", selected.paymentStatus],
              ["Order Status", selected.status],
              ["Delivery Address", `${selected.deliveryAddress?.street||""}, ${selected.deliveryAddress?.city||""}`],
              ["Notes", selected.notes || "—"],
              ["Date", new Date(selected.createdAt).toLocaleString()],
            ].map(([k,v]) => (
              <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)",fontSize:14}}>
                <span style={{color:"var(--text-3)"}}>{k}</span>
                <span style={{fontWeight:600,maxWidth:"55%",textAlign:"right"}}>{v}</span>
              </div>
            ))}

            {/* Delivery / Driver Info — full table for traders & farmers */}
            {(selected.vehiclePlate || selected.driverName || selected.driverPhone) ? (
              <div style={{background:"var(--bg-2)",borderRadius:12,padding:"16px",marginTop:16,border:"1px solid var(--border)"}}>
                <div style={{fontSize:12,color:"var(--text-3)",marginBottom:12,fontWeight:700,textTransform:"uppercase",letterSpacing:1,display:"flex",alignItems:"center",gap:6}}>
                  <TruckIcon /> Delivery Information
                </div>
                <table style={{width:"100%",borderCollapse:"collapse"}}>
                  <thead>
                    <tr style={{background:"var(--bg-input)"}}>
                      <th style={{padding:"8px 12px",textAlign:"left",fontSize:12,color:"var(--text-3)",fontWeight:600,borderRadius:"6px 0 0 6px"}}>Field</th>
                      <th style={{padding:"8px 12px",textAlign:"left",fontSize:12,color:"var(--text-3)",fontWeight:600,borderRadius:"0 6px 6px 0"}}>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.vehiclePlate && (
                      <tr>
                        <td style={{padding:"10px 12px",fontSize:14,color:"var(--text-2)",borderBottom:"1px solid var(--border)"}}>Vehicle Plate</td>
                        <td style={{padding:"10px 12px",fontSize:14,fontWeight:700,fontFamily:"monospace",background:"var(--bg-input)",borderRadius:6,borderBottom:"1px solid var(--border)"}}>{selected.vehiclePlate}</td>
                      </tr>
                    )}
                    {selected.driverName && (
                      <tr>
                        <td style={{padding:"10px 12px",fontSize:14,color:"var(--text-2)",borderBottom:"1px solid var(--border)"}}>Driver Name</td>
                        <td style={{padding:"10px 12px",fontSize:14,fontWeight:600,borderBottom:"1px solid var(--border)"}}>{selected.driverName}</td>
                      </tr>
                    )}
                    {selected.driverPhone && (
                      <tr>
                        <td style={{padding:"10px 12px",fontSize:14,color:"var(--text-2)"}}>Driver Phone</td>
                        <td style={{padding:"10px 12px",fontSize:14,fontWeight:600}}>
                          <a href={`tel:${selected.driverPhone}`} style={{color:"var(--accent)",textDecoration:"none"}}>{selected.driverPhone}</a>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (selected.status === "completed" && (
              <div style={{background:"var(--bg-2)",borderRadius:12,padding:"14px 16px",marginTop:16,border:"1px dashed var(--border)",textAlign:"center",color:"var(--text-3)",fontSize:13}}>
                No delivery information recorded
              </div>
            ))}

            {/* Return / Refund details — shown to both farmer and trader */}
            {selected.status === "refunded" && (
              <div style={{background:"rgba(239,68,68,.07)",borderRadius:12,padding:"14px 16px",marginTop:16,border:"1px solid rgba(239,68,68,.2)"}}>
                <div style={{fontSize:12,fontWeight:700,color:"#ef4444",marginBottom:8,textTransform:"uppercase"}}>Return / Refund Details</div>
                {selected.refundReason && <div style={{fontSize:13,marginBottom:4}}><strong>Reason:</strong> {selected.refundReason}</div>}
                {selected.refundedAt && <div style={{fontSize:12,color:"var(--text-4)"}}>Refunded: {new Date(selected.refundedAt).toLocaleString()}</div>}
                {selected.refundAmount && <div style={{fontSize:13,marginTop:4,color:"#ef4444",fontWeight:700}}>Amount refunded: EGP {selected.refundAmount?.toLocaleString()}</div>}
              </div>
            )}
            {selected.status === "cancelled" && selected.cancellationReason && (
              <div style={{background:"var(--bg-2)",borderRadius:12,padding:"14px 16px",marginTop:16,border:"1px solid var(--border)"}}>
                <div style={{fontSize:12,fontWeight:700,color:"var(--text-3)",marginBottom:8,textTransform:"uppercase"}}>Cancellation Details</div>
                <div style={{fontSize:13}}><strong>Reason:</strong> {selected.cancellationReason}</div>
                {selected.cancelledAt && <div style={{fontSize:12,color:"var(--text-4)",marginTop:4}}>Cancelled: {new Date(selected.cancelledAt).toLocaleString()}</div>}
                {selected.cancelledBy && <div style={{fontSize:12,color:"var(--text-4)"}}>By: {selected.cancelledBy}</div>}
              </div>
            )}

            {/* Farmer: accept / reject / complete actions */}
            {user?.role === "farmer" && selected.status === "pending" && (
              <div style={{display:"flex",gap:10,marginTop:16}}>
                <button className="btn btn-outline" style={{flex:1}} disabled={actionLoading} onClick={() => handleAccept(selected._id)}>
                  <CheckIcon /> Accept
                </button>
                <button className="btn btn-danger" style={{flex:1}} disabled={actionLoading} onClick={() => handleReject(selected._id)}>
                  <XIcon /> Reject
                </button>
              </div>
            )}
            {user?.role === "farmer" && selected.status === "accepted" && (
              <div style={{marginTop:16}}>
                <div className="field" style={{marginBottom:10}}>
                  <label style={{fontSize:13}}>Vehicle Plate Number <span style={{color:"var(--text-4)",fontWeight:400}}>(e.g. AB1234 or أب١٢٣٤)</span></label>
                  <input
                    value={vehiclePlate}
                    onChange={e => { setVehiclePlate(e.target.value.toUpperCase()); setDeliveryErrors(p => ({...p, plate: undefined})); }}
                    placeholder="e.g. AB1234"
                    style={{borderColor: deliveryErrors.plate ? "var(--danger)" : undefined}}
                    maxLength={8} />
                  {deliveryErrors.plate && <div style={{fontSize:11,color:"var(--danger)",marginTop:3}}>⚠ {deliveryErrors.plate}</div>}
                </div>
                <div className="field" style={{marginBottom:10}}>
                  <label style={{fontSize:13}}>Driver Name <span style={{color:"var(--text-4)",fontWeight:400}}>(Arabic or English)</span></label>
                  <input
                    value={driverName}
                    onChange={e => { setDriverName(e.target.value); setDeliveryErrors(p => ({...p, name: undefined})); }}
                    placeholder="Driver full name"
                    style={{borderColor: deliveryErrors.name ? "var(--danger)" : undefined}} />
                  {deliveryErrors.name && <div style={{fontSize:11,color:"var(--danger)",marginTop:3}}>⚠ {deliveryErrors.name}</div>}
                </div>
                <div className="field" style={{marginBottom:14}}>
                  <label style={{fontSize:13}}>Driver Phone <span style={{color:"var(--text-4)",fontWeight:400}}>(11 digits)</span></label>
                  <input
                    value={driverPhone}
                    onChange={e => { setDriverPhone(e.target.value.replace(/[^\d\s\-]/g, "")); setDeliveryErrors(p => ({...p, phone: undefined})); }}
                    placeholder="01xxxxxxxxx"
                    maxLength={13}
                    style={{borderColor: deliveryErrors.phone ? "var(--danger)" : undefined}} />
                  {deliveryErrors.phone && <div style={{fontSize:11,color:"var(--danger)",marginTop:3}}>⚠ {deliveryErrors.phone}</div>}
                  {!deliveryErrors.phone && driverPhone && (
                    <div style={{fontSize:11,color:"var(--text-4)",marginTop:3}}>
                      {driverPhone.replace(/[\s\-]/g,"").length}/11 digits
                    </div>
                  )}
                </div>
                <button className="btn btn-primary btn-full" disabled={actionLoading} onClick={() => handleComplete(selected._id)}>
                  <CheckIcon /> Mark as Completed & Send Delivery Info
                </button>
              </div>
            )}
            {user?.role === "farmer" && (selected.status === "completed" || selected.status === "accepted") && (
              <div style={{marginTop:10}}>
                <button className="btn btn-danger btn-full" disabled={actionLoading} onClick={() => setShowRefundModal(true)}>
                  <RefundIcon /> Issue Refund
                </button>
              </div>
            )}

            {/* Refund info for trader */}
            {user?.role === "trader" && selected.status === "refunded" && (
              <div style={{marginTop:16,background:"rgba(239,83,80,0.1)",border:"1px solid var(--danger)",borderRadius:10,padding:"12px 16px"}}>
                <div style={{fontWeight:700,color:"var(--danger)",marginBottom:6,fontSize:14}}>{lang==="ar"?"تم الاسترداد":"Order Refunded"}</div>
                <div style={{fontSize:13,color:"var(--text-2)"}}>{lang==="ar"?"السبب:":"Reason:"} {selected.refundReason || (lang==="ar"?"لم يُذكر سبب":"No reason provided")}</div>
                {selected.refundedAt && <div style={{fontSize:12,color:"var(--text-3)",marginTop:4}}>{lang==="ar"?"تاريخ الاسترداد:":"Refunded at:"} {new Date(selected.refundedAt).toLocaleString()}</div>}
              </div>
            )}

            {/* Trader: rate after completion */}
            {user?.role === "trader" && selected.status === "completed" && (
              <div style={{marginTop:16}}>
                <button className="btn btn-outline btn-full" onClick={openRatingModal} disabled={checkingReview}>
                  {checkingReview ? <><span className="spinner" style={{width:14,height:14}} /> Checking…</> : "Rate Product & Farmer"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {showRefundModal && selected && (
        <div className="modal-overlay" onClick={() => setShowRefundModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:440}}>
            <div className="modal-header">
              <div className="modal-title">Issue Refund</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowRefundModal(false)}>×</button>
            </div>
            <p style={{color:"var(--text-2)",fontSize:14,marginBottom:16}}>
              You are about to issue a refund for order <strong>{selected._id?.slice(-8)}</strong>. This works even if the order is already completed.
            </p>
            <div style={{background:"var(--bg-2)",borderRadius:8,padding:12,marginBottom:16,border:"1px solid var(--border)"}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:14}}>
                <span style={{color:"var(--text-3)"}}>Refund Amount</span>
                <span style={{fontWeight:700,color:"#22c55e"}}>EGP {selected.totalPrice?.toLocaleString()}</span>
              </div>
            </div>
            <div className="field">
              <label>Reason for Refund (optional)</label>
              <textarea value={refundReason} onChange={e => setRefundReason(e.target.value)} placeholder="Explain the reason for refund…" rows={3} style={{width:"100%",background:"var(--bg-2)",border:"1px solid var(--border)",borderRadius:8,padding:10,color:"var(--text-1)",resize:"vertical"}} />
            </div>
            <div style={{display:"flex",gap:10,marginTop:16}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={() => setShowRefundModal(false)}>Cancel</button>
              <button className="btn btn-danger" style={{flex:1}} disabled={actionLoading} onClick={handleRefund}>
                {actionLoading ? "Processing…" : "Confirm Refund"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && selected && (
        <div className="modal-overlay" onClick={() => { setShowRatingModal(false); setAlreadyReviewed(false); }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:440}}>
            <div className="modal-header">
              <div className="modal-title">Rate Your Experience</div>
              <button className="btn btn-ghost btn-sm" onClick={() => { setShowRatingModal(false); setAlreadyReviewed(false); }}>×</button>
            </div>
            {alreadyReviewed ? (
              <div style={{textAlign:"center",padding:32}}>
                <div style={{marginBottom:12,display:"flex",justifyContent:"center"}}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" style={{width:56,height:56}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="#f59e0b"/></svg>
                </div>
                <div style={{fontWeight:700,fontSize:18,color:"var(--text-1)",marginBottom:8}}>Already Reviewed</div>
                <div style={{fontSize:14,color:"var(--text-3)",marginBottom:24}}>You've already submitted a review for this order.</div>
                <button className="btn btn-ghost" onClick={() => { setShowRatingModal(false); setAlreadyReviewed(false); }}>Close</button>
              </div>
            ) : ratingSuccess ? (
              <div style={{textAlign:"center",padding:32}}>
                <div style={{marginBottom:12,display:"flex",justifyContent:"center"}}><svg viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" style={{width:56,height:56}}><circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/></svg></div>
                <div style={{fontWeight:700,fontSize:18,color:"#22c55e"}}>Thank you for your review!</div>
              </div>
            ) : (
              <>
                <p style={{color:"var(--text-2)",fontSize:14,marginBottom:20}}>
                  Rate your experience with <strong>{selected.farmerCrop?.name}</strong> from <strong>{selected.seller?.userName}</strong>
                </p>
                <StarRating value={productRating} onChange={setProductRating} label={<span style={{display:"flex",alignItems:"center",gap:6}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:15,height:15,color:"#4caf50"}}><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>Product Quality Rating</span>} />
                <StarRating value={farmerRating} onChange={setFarmerRating} label={<span style={{display:"flex",alignItems:"center",gap:6}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:15,height:15,color:"#42a5f5"}}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>Farmer Rating</span>} />
                <div className="field">
                  <label>Comment (optional)</label>
                  <textarea value={ratingComment} onChange={e => setRatingComment(e.target.value)} placeholder="Share your experience…" rows={3} style={{width:"100%",background:"var(--bg-2)",border:"1px solid var(--border)",borderRadius:8,padding:10,color:"var(--text-1)",resize:"vertical"}} />
                </div>
                <div style={{display:"flex",gap:10,marginTop:16}}>
                  <button className="btn btn-ghost" style={{flex:1}} onClick={() => setShowRatingModal(false)}>Cancel</button>
                  <button className="btn btn-primary" style={{flex:1}} disabled={actionLoading||(!productRating&&!farmerRating)} onClick={handleRatingSubmit}>
                    {actionLoading ? "Submitting…" : "Submit Rating"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Confirm Receipt Modal */}
      {showConfirmReceiptModal && confirmReceiptOrder && (
        <div className="modal-overlay" onClick={() => setShowConfirmReceiptModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{maxWidth:440}}>
            <div className="modal-header">
              <div className="modal-title" style={{display:"flex",alignItems:"center",gap:8}}><svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" style={{width:18,height:18}}><polyline points="20 6 9 17 4 12"/></svg>Confirm Shipment Receipt</div>
              <button className="btn btn-ghost btn-sm" onClick={() => { setShowConfirmReceiptModal(false); setConfirmReceiptOrder(null); }}>×</button>
            </div>
            <div style={{background:"var(--bg-2)",borderRadius:10,padding:"14px 16px",marginBottom:16,border:"1px solid var(--border)"}}>
              <div style={{fontSize:14,color:"var(--text-2)",marginBottom:8}}>
                هل تأكد استلام الشحنة الخاصة بالطلب؟<br/>
                <span style={{color:"var(--text-3)",fontSize:12}}>Did you receive the shipment for this order?</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:14,marginTop:8}}>
                <span style={{color:"var(--text-3)"}}>Order ID</span>
                <span style={{fontWeight:700}}>#{confirmReceiptOrder._id?.slice(-8).toUpperCase()}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:14,marginTop:4}}>
                <span style={{color:"var(--text-3)"}}>Farmer</span>
                <span style={{fontWeight:600}}>{confirmReceiptOrder.seller?.userName || "—"}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:14,marginTop:4}}>
                <span style={{color:"var(--text-3)"}}>Amount</span>
                <span style={{fontWeight:700,color:"var(--accent)"}}>EGP {confirmReceiptOrder.totalPrice?.toLocaleString()}</span>
              </div>
            </div>
            <p style={{fontSize:13,color:"var(--text-3)",marginBottom:16}}>
              بعد التأكيد، سيتم إخطار الفلاح والإدارة بأنك استلمت الشحنة بالفعل.<br/>
              <span style={{fontSize:12}}>After confirmation, the farmer and admin will be notified that you received the shipment.</span>
            </p>
            <div style={{display:"flex",gap:10,marginTop:4}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={() => { setShowConfirmReceiptModal(false); setConfirmReceiptOrder(null); }}>Cancel</button>
              <button className="btn btn-primary" style={{flex:1}} disabled={actionLoading} onClick={() => handleConfirmReceipt(confirmReceiptOrder._id)}>
                {actionLoading ? "Confirming…" : "Confirm Receipt"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
