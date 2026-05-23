import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { cropAPI, orderAPI, chatAPI, reviewAPI, farmerCropAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

/* ─── Icons ─────────────────────────────────────────── */
const Ic = {
  pin:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  star:   <svg viewBox="0 0 24 24" fill="currentColor" style={{width:14,height:14,color:"#f59e0b"}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  starO:  <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" style={{width:14,height:14}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  cart:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>,
  chat:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  warn:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  check:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><polyline points="20 6 9 17 4 12"/></svg>,
  credit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  cash:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  img:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  close:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  back:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
  user:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
};

function StarRow({ value, count }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:4}}>
      {[1,2,3,4,5].map(n => (
        <span key={n}>{n <= Math.round(value) ? Ic.star : Ic.starO}</span>
      ))}
      {count > 0 && <span style={{fontSize:12,color:"var(--text-3)",marginLeft:4}}>({count} reviews)</span>}
    </div>
  );
}

/* ─── Interactive Star Rating Input ─────────────────── */
function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{display:"flex",gap:4}}>
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button"
          onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          style={{background:"none",border:"none",cursor:"pointer",padding:2}}>
          <svg viewBox="0 0 24 24" fill={n<=(hover||value)?"#f59e0b":"none"} stroke="#f59e0b" strokeWidth="2" style={{width:22,height:22}}>
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function CropDetailPage() {
  const { id } = useParams();
  const nav    = useNavigate();
  const { user } = useAuth();
  const [crop, setCrop]     = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderModal, setOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({ quantity: 25, paymentMethod: "cash", cardLast4: "" });
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");
  const [activeImg, setActiveImg] = useState(0);
  const [farmerOtherCrops, setFarmerOtherCrops] = useState([]);
  const [extraItems, setExtraItems] = useState({});
  const [myRating, setMyRating] = useState(0);
  const [myComment, setMyComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [completedOrderId, setCompletedOrderId] = useState(null);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);

  useEffect(() => {
    Promise.all([
      cropAPI.getOne(id),
      reviewAPI.getByCrop(id),
    ]).then(([c, r]) => {
      const cropData = c.data.date;
      setCrop(cropData);
      setReviews(r.data.date.reviews || []);
    }).catch(() => {}).finally(() => setLoading(false));

    // Fetch completed orders to enable review + check if already reviewed
    if (user?.role === "trader") {
      Promise.all([
        orderAPI.getAll({ limit: 50 }),
        reviewAPI.getMyReview(id),
      ]).then(([ordersRes, myReviewRes]) => {
        const orders = ordersRes.data?.date?.orders || ordersRes.data?.date || [];
        const done = orders.find(o =>
          (o.status === "completed" || o.status === "refunded") &&
          (o.farmerCrop?._id === id || o.farmerCrop === id ||
           (o.items || []).some(it => it.farmerCrop?._id === id || it.farmerCrop === id))
        );
        if (done) setCompletedOrderId(done._id);
        if (myReviewRes.data?.date?.review) setAlreadyReviewed(true);
      }).catch(() => {});
    }

    return () => {};
  }, [id, user]);

  const MIN_QTY = 25;

  const placeOrder = async () => {
    setOrderError(""); setOrdering(true);
    try {
      // Validate minimum quantity per item
      if (Number(orderForm.quantity) < MIN_QTY) {
        setOrderError(`Minimum order quantity is ${MIN_QTY} ${crop.unit} per item.`);
        setOrdering(false);
        return;
      }
      const badExtra = Object.entries(extraItems).find(([, qty]) => Number(qty) < MIN_QTY);
      if (badExtra) {
        const badCrop = farmerOtherCrops.find(c => c._id === badExtra[0]);
        setOrderError(`Minimum quantity for "${badCrop?.name || "each item"}" is ${MIN_QTY} ${crop.unit}.`);
        setOrdering(false);
        return;
      }
      const hasExtras = Object.keys(extraItems).length > 0;
      if (hasExtras) {
        const items = [
          { farmerCropId: id, quantity: Number(orderForm.quantity) },
          ...Object.entries(extraItems).map(([cropId, qty]) => ({ farmerCropId: cropId, quantity: Number(qty) })),
        ];
        await orderAPI.createMulti({
          sellerId: crop.farmer._id, items,
          paymentMethod: orderForm.paymentMethod,
          cardLast4: orderForm.paymentMethod === "visa" ? orderForm.cardLast4 : undefined,
        });
      } else {
        await orderAPI.create({
          farmerCropId: id,
          quantity: Number(orderForm.quantity),
          paymentMethod: orderForm.paymentMethod,
          cardLast4: orderForm.paymentMethod === "visa" ? orderForm.cardLast4 : undefined,
        });
      }
      setOrderSuccess("Order placed successfully!");
      setOrderModal(false);
      setTimeout(() => nav("/dashboard/orders"), 1500);
    } catch (err) {
      setOrderError(err.response?.data?.message || "Order failed");
    }
    setOrdering(false);
  };

  const startChat = async () => {
    try { await chatAPI.start({ receiverId: crop.farmer._id }); nav("/dashboard/chat"); } catch {}
  };

  const submitReview = async () => {
    if (!myRating || !completedOrderId) return;
    setSubmittingReview(true);
    try {
      await reviewAPI.create({ orderId: completedOrderId, productRating: myRating, farmerRating: myRating, comment: myComment });
      setReviewSuccess("Review submitted! Thank you.");
      setAlreadyReviewed(true);
      const r = await reviewAPI.getByCrop(id);
      setReviews(r.data.date.reviews || []);
      setMyRating(0); setMyComment("");
    } catch (e) {
      setReviewSuccess(e?.response?.data?.message || "Failed to submit review.");
    }
    setSubmittingReview(false);
  };

  // Compute rating breakdown
  const ratingBreakdown = [5,4,3,2,1].map(star => ({
    star,
    count: reviews.filter(r => Math.round(r.productRating||r.rating) === star).length
  }));

  const extraTotal = Object.entries(extraItems).reduce((sum, [cropId, qty]) => {
    const oc = farmerOtherCrops.find(x => x._id === cropId);
    return sum + (oc ? oc.pricePerUnit * qty : 0);
  }, 0);
  const mainTotal = (crop?.pricePerUnit || 0) * (Number(orderForm.quantity) || 0);
  const grandTotal = mainTotal + extraTotal;

  if (loading) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300}}><span className="spinner" style={{width:32,height:32}} /></div>;
  if (!crop) return <div className="alert alert-error" style={{display:"flex",alignItems:"center",gap:8}}>{Ic.warn} Crop not found</div>;

  return (
    <div className="fade-up">
      {/* Back */}
      <button className="btn btn-ghost btn-sm" onClick={() => nav(-1)} style={{marginBottom:16,display:"flex",alignItems:"center",gap:6}}>
        {Ic.back} Back
      </button>

      {orderSuccess && <div className="alert alert-success" style={{marginBottom:16,display:"flex",alignItems:"center",gap:8}}>{Ic.check} {orderSuccess}</div>}

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:28,marginBottom:28}}>
        {/* Left: Images */}
        <div>
          <div style={{borderRadius:16,overflow:"hidden",background:"var(--bg-input)",aspectRatio:"4/3",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 20px rgba(0,0,0,.1)"}}>
            {crop.images?.[activeImg]?.secure_url
              ? <img src={crop.images[activeImg].secure_url} alt={crop.name} style={{width:"100%",height:"100%",objectFit:"cover"}} />
              : <div style={{opacity:.3}}>{Ic.img}</div>
            }
          </div>
          {crop.images?.length > 1 && (
            <div style={{display:"flex",gap:8,marginTop:10,flexWrap:"wrap"}}>
              {crop.images.map((img, i) => (
                <div key={i} onClick={() => setActiveImg(i)}
                  style={{width:64,height:64,borderRadius:10,overflow:"hidden",cursor:"pointer",border:`2px solid ${i===activeImg?"var(--accent)":"var(--border)"}`,transition:"border .15s"}}>
                  <img src={img.secure_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info */}
        <div>
          <h1 style={{fontSize:26,fontWeight:900,marginBottom:6,lineHeight:1.2}}>{crop.name}</h1>

          {/* Rating summary */}
          {crop.averageRating > 0 && (
            <div style={{marginBottom:12}}>
              <StarRow value={crop.averageRating} count={crop.reviewCount} />
            </div>
          )}

          {/* Price */}
          {crop.priceTiers?.length > 1 ? (
            <div style={{marginBottom:16}}>
              <div style={{fontSize:12,color:"var(--text-3)",marginBottom:8,fontWeight:600}}>Two price tiers available</div>
              {crop.priceTiers.map((tier, i) => (
                <div key={i} style={{padding:"10px 14px",background:"var(--bg-input)",borderRadius:10,marginBottom:8,border:"1px solid var(--border)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{fontWeight:700,fontSize:16,color:i===0?"var(--accent)":"#f9a825"}}>EGP {tier.pricePerUnit}/{crop.unit}</span>
                    <span className="badge badge-neutral" style={{fontSize:10}}>{tier.quantity} {crop.unit} available</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{fontSize:30,fontWeight:900,color:"var(--accent)",marginBottom:14}}>
              EGP {crop.pricePerUnit}<span style={{fontSize:16,fontWeight:500,color:"var(--text-3)"}}>/{crop.unit}</span>
            </div>
          )}

          {/* Tags */}
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
            <span className="badge badge-success">Available</span>
            <span className="badge badge-neutral">{crop.quantity} {crop.unit} in stock</span>
            {crop.category && <span className="badge badge-info">{crop.category.name}</span>}
          </div>

          {/* Details grid */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
            {[
              { label:"Location",    val: crop.governorate || crop.farmer?.address?.governorate || "—", icon: Ic.pin },
              { label:"Farmer",      val: crop.farmer?.userName || "—", icon: Ic.user },
              { label:"Quantity",    val: `${crop.quantity} ${crop.unit}`, icon: null },
              { label:"Category",    val: crop.category?.name || "—", icon: null },
            ].map(d => (
              <div key={d.label} style={{background:"var(--bg-input)",borderRadius:10,padding:"10px 14px"}}>
                <div style={{fontSize:11,color:"var(--text-3)",marginBottom:2}}>{d.label}</div>
                <div style={{fontWeight:600,fontSize:13,display:"flex",alignItems:"center",gap:4}}>
                  {d.icon && <span>{d.icon}</span>} {d.val}
                </div>
              </div>
            ))}
          </div>

          {/* Farmer card */}
          <div style={{border:"1px solid var(--border)",borderRadius:12,padding:"14px 16px",marginBottom:16,background:"var(--bg-input)"}}>
            <div style={{fontSize:12,color:"var(--text-3)",marginBottom:8,fontWeight:600}}>Farmer</div>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div className="avatar" style={{width:42,height:42,fontSize:15}}>
                {crop.farmer?.profilePicture?.secure_url
                  ? <img src={crop.farmer.profilePicture.secure_url} alt={crop.farmer.userName} />
                  : crop.farmer?.userName?.slice(0,2).toUpperCase()}
              </div>
              <div>
                <div style={{fontWeight:700,fontSize:14}}>{crop.farmer?.userName}</div>
                <div style={{fontSize:12,color:"var(--text-3)",display:"flex",alignItems:"center",gap:4}}>
                  {Ic.pin} {crop.farmer?.address?.governorate || crop.governorate || "—"}
                </div>
              </div>
            </div>
          </div>

          {crop.description && <p style={{color:"var(--text-2)",fontSize:14,lineHeight:1.7,marginBottom:16}}>{crop.description}</p>}

          {user?.role === "trader" && (
            <div style={{display:"flex",gap:10}}>
              <button className="btn btn-primary" style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}
                onClick={async () => {
                  setOrderModal(true); setExtraItems({});
                  if (crop?.farmer?._id) {
                    try {
                      const r = await farmerCropAPI.getByFarmer(crop.farmer._id, { limit: 10, status: "available" });
                      const d = r.data?.date || r.data?.data;
                      setFarmerOtherCrops((d?.crops || []).filter(c => c._id !== crop._id));
                    } catch { setFarmerOtherCrops([]); }
                  }
                }}>
                {Ic.cart} Place Order
              </button>
              <button className="btn btn-outline" onClick={startChat} style={{display:"flex",alignItems:"center",gap:8}}>
                {Ic.chat} Chat with Farmer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Rating Breakdown */}
      {reviews.length > 0 && (
        <div className="card" style={{marginBottom:24}}>
          <div className="card-header"><div className="card-title">Rating Breakdown</div></div>
          <div style={{display:"grid",gridTemplateColumns:"auto 1fr auto",gap:"6px 12px",alignItems:"center",maxWidth:400}}>
            {ratingBreakdown.map(({ star, count }) => (
              <React.Fragment key={star}>
                <span style={{fontSize:12,color:"var(--text-3)",whiteSpace:"nowrap"}}>{star} stars</span>
                <div style={{background:"var(--bg-input)",borderRadius:4,height:8,overflow:"hidden"}}>
                  <div style={{height:"100%",background:"#f59e0b",borderRadius:4,width:`${reviews.length>0?(count/reviews.length*100):0}%`,transition:"width .3s"}} />
                </div>
                <span style={{fontSize:12,color:"var(--text-3)",textAlign:"right"}}>{count}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <div className="card" style={{marginBottom:24}}>
          <div className="card-header"><div className="card-title">Reviews ({reviews.length})</div></div>
          {reviews.map(r => (
            <div key={r._id} style={{padding:"12px 0",borderBottom:"1px solid var(--border)"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
                <div className="avatar" style={{width:32,height:32,fontSize:11}}>
                  {r.reviewer?.userName?.slice(0,2).toUpperCase()}
                </div>
                <span style={{fontWeight:600,fontSize:14}}>{r.reviewer?.userName}</span>
                <StarRow value={r.productRating||r.rating||0} count={0} />
                <span style={{fontSize:11,color:"var(--text-4)",marginLeft:"auto"}}>{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
              {r.comment && <p style={{fontSize:13,color:"var(--text-2)",margin:0}}>{r.comment}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Write Review */}
      {user?.role === "trader" && (
        <div className="card" style={{marginBottom:24}}>
          <div className="card-header"><div className="card-title">Write a Review</div></div>
          {alreadyReviewed ? (
            <div className="alert alert-success" style={{display:"flex",alignItems:"center",gap:8}}>
              {Ic.check} You have already reviewed this product. Thank you!
            </div>
          ) : !completedOrderId ? (
            <div className="alert alert-info" style={{display:"flex",alignItems:"center",gap:8}}>
              {Ic.warn} You can only review this product after completing an order.
            </div>
          ) : (
            <>
              {reviewSuccess && <div className="alert alert-success" style={{marginBottom:12,display:"flex",alignItems:"center",gap:8}}>{Ic.check} {reviewSuccess}</div>}
              <StarInput value={myRating} onChange={setMyRating} />
              <textarea value={myComment} onChange={e => setMyComment(e.target.value)}
                placeholder="Share your experience with this product..."
                style={{marginTop:10,width:"100%",background:"var(--bg-input)",border:"1px solid var(--border)",borderRadius:10,padding:"10px 14px",fontSize:13,color:"var(--text-1)",resize:"vertical",minHeight:80,outline:"none",boxSizing:"border-box"}} />
              <button className="btn btn-primary btn-sm" onClick={submitReview} disabled={!myRating || submittingReview} style={{marginTop:10}}>
                {submittingReview ? "Submitting..." : "Submit Review"}
              </button>
            </>
          )}
        </div>
      )}

      {/* Order Modal */}
      {orderModal && (
        <div className="modal-overlay" onClick={() => setOrderModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Place Order — {crop.name}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setOrderModal(false)}>
                <span style={{width:16,height:16}}>{Ic.close}</span>
              </button>
            </div>
            {orderError && <div className="alert alert-error" style={{marginBottom:12,display:"flex",alignItems:"center",gap:8}}>{Ic.warn} {orderError}</div>}

            <div className="field">
              <label>Quantity ({crop.unit}) — <span style={{color:"var(--accent)",fontWeight:700}}>Minimum: 25</span></label>
              <input type="number" min={25} max={crop.quantity}
                value={orderForm.quantity}
                onChange={e => {
                  const v = Math.max(0, Number(e.target.value));
                  setOrderForm(f => ({...f, quantity: v}));
                }}
                style={{borderColor: Number(orderForm.quantity) < 25 && orderForm.quantity !== "" ? "var(--danger)" : undefined}} />
              <div style={{fontSize:12,marginTop:4,color: Number(orderForm.quantity) < 25 && Number(orderForm.quantity) > 0 ? "var(--danger)" : "var(--text-3)"}}>
                {Number(orderForm.quantity) < 25 && Number(orderForm.quantity) > 0
                  ? `⚠ Minimum is 25 ${crop.unit}`
                  : `Max: ${crop.quantity} ${crop.unit}`}
              </div>
            </div>

            {/* Payment Method */}
            <div className="field">
              <label>Payment Method</label>
              <div style={{display:"flex",gap:10}}>
                {[{id:"cash",icon:Ic.cash,label:"Cash"},{id:"visa",icon:Ic.credit,label:"Visa"}].map(m => (
                  <div key={m.id} onClick={() => setOrderForm(f => ({...f, paymentMethod: m.id}))}
                    style={{flex:1,padding:12,borderRadius:10,cursor:"pointer",
                      border:`2px solid ${orderForm.paymentMethod===m.id?"var(--accent)":"var(--border)"}`,
                      background:orderForm.paymentMethod===m.id?"var(--accent-glow)":"var(--bg-input)",
                      display:"flex",alignItems:"center",justifyContent:"center",gap:8,
                      color:orderForm.paymentMethod===m.id?"var(--accent)":"var(--text-2)",fontWeight:600}}>
                    {m.icon} {m.label}
                  </div>
                ))}
              </div>
            </div>

            {orderForm.paymentMethod === "visa" && (
              <div style={{border:"1px solid var(--border)",borderRadius:10,padding:16,background:"var(--bg-input)",marginBottom:8}}>
                <div style={{fontWeight:700,fontSize:13,marginBottom:12,color:"var(--accent)",display:"flex",alignItems:"center",gap:6}}>
                  {Ic.credit} Card Details
                </div>
                <div className="field" style={{marginBottom:10}}>
                  <label style={{fontSize:12}}>Card Number</label>
                  <input placeholder="XXXX  XXXX  XXXX  XXXX" maxLength={19}
                    value={orderForm.cardNumber || ""}
                    onChange={e => {
                      const v = e.target.value.replace(/\D/g,"").slice(0,16);
                      const formatted = v.match(/.{1,4}/g)?.join("  ") || v;
                      setOrderForm(f => ({ ...f, cardNumber: formatted, cardLast4: v.slice(-4) }));
                    }}
                    style={{ letterSpacing: 2, fontFamily: "monospace" }} />
                </div>
                <div style={{display:"flex",gap:10}}>
                  <div className="field" style={{flex:1,marginBottom:0}}>
                    <label style={{fontSize:12}}>Expiry (MM/YY)</label>
                    <input placeholder="MM/YY" maxLength={5} value={orderForm.cardExpiry || ""}
                      onChange={e => {
                        let v = e.target.value.replace(/\D/g,"");
                        if (v.length >= 2) v = v.slice(0,2) + "/" + v.slice(2,4);
                        setOrderForm(f => ({ ...f, cardExpiry: v }));
                      }} />
                  </div>
                  <div className="field" style={{flex:1,marginBottom:0}}>
                    <label style={{fontSize:12}}>CVV</label>
                    <input placeholder="123" maxLength={3} type="password"
                      value={orderForm.cvv || ""}
                      onChange={e => setOrderForm(f => ({ ...f, cvv: e.target.value.replace(/\D/g,"").slice(0,3) }))} />
                  </div>
                </div>
              </div>
            )}

            {/* Other crops from same farmer */}
            {farmerOtherCrops.length > 0 && (
              <div style={{marginBottom:14}}>
                <div style={{fontSize:13,fontWeight:700,color:"var(--text-2)",marginBottom:8}}>Add more from this farmer</div>
                <div style={{display:"flex",flexDirection:"column",gap:6}}>
                  {farmerOtherCrops.map(oc => (
                    <div key={oc._id} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",background:"var(--bg-hover)",borderRadius:8,border:"1px solid var(--border)"}}>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontWeight:600,fontSize:13}}>{oc.name}</div>
                        <div style={{fontSize:11,color:"var(--text-3)"}}>EGP {oc.pricePerUnit}/{oc.unit} · {oc.quantity} available</div>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                        <input type="number" min={0} max={oc.quantity} placeholder="0"
                          value={extraItems[oc._id] || ""}
                          onChange={e => setExtraItems(prev => {
                            const v = Number(e.target.value);
                            if (!v) { const n = {...prev}; delete n[oc._id]; return n; }
                            return {...prev, [oc._id]: Math.min(v, oc.quantity)};
                          })}
                          style={{width:64,textAlign:"center",padding:"4px 8px",borderRadius:6,
                            border:`1px solid ${extraItems[oc._id] && extraItems[oc._id] < 25 ? "var(--danger)" : "var(--border)"}`,
                            background:"var(--bg-input)",color:"var(--text-1)",fontSize:13}} />
                        {extraItems[oc._id] > 0 && extraItems[oc._id] < 25 && (
                          <span style={{fontSize:10,color:"var(--danger)",whiteSpace:"nowrap"}}>min 25</span>
                        )}
                      </div>
                      <span style={{fontSize:12,color:"var(--text-3)",minWidth:60,textAlign:"right"}}>
                        {extraItems[oc._id] ? `EGP ${(extraItems[oc._id]*oc.pricePerUnit).toLocaleString()}` : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Total */}
            <div style={{background:"var(--bg-hover)",borderRadius:10,padding:"14px 16px",marginBottom:16}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:6}}>
                <span style={{color:"var(--text-3)"}}>{crop.name}</span>
                <span>EGP {mainTotal.toLocaleString()}</span>
              </div>
              {Object.entries(extraItems).map(([cropId, qty]) => {
                const oc = farmerOtherCrops.find(x => x._id === cropId);
                if (!oc) return null;
                return (
                  <div key={cropId} style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:6}}>
                    <span style={{color:"var(--text-3)"}}>{oc.name}</span>
                    <span>EGP {(oc.pricePerUnit * qty).toLocaleString()}</span>
                  </div>
                );
              })}
              <div style={{display:"flex",justifyContent:"space-between",fontWeight:900,fontSize:16,borderTop:"1px solid var(--border)",paddingTop:10,marginTop:4}}>
                <span>Total</span>
                <span style={{color:"var(--accent)"}}>EGP {grandTotal.toLocaleString()}</span>
              </div>
            </div>

            <div style={{display:"flex",gap:10}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={() => setOrderModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{flex:1}} onClick={placeOrder}
                disabled={ordering || Number(orderForm.quantity) < 25 || Object.values(extraItems).some(q => q > 0 && q < 25)}>
                {ordering ? <><span className="spinner" style={{width:14,height:14}} /> Placing…</> : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
