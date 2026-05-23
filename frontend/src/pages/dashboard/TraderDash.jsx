import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { orderAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const COLORS  = ["#4caf50","#42a5f5","#ff9800","#ef5350"];
const STATUS_COLOR = { pending:"badge-warning", accepted:"badge-info", rejected:"badge-danger", completed:"badge-success", cancelled:"badge-neutral", refunded:"badge-danger" };

/* ─── Icons ─────────────────────────────────────────── */
const Ic = {
  orders:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>,
  market:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  chart:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  chat:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  money:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  pending: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  bot:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><circle cx="8" cy="16" r="1" fill="currentColor"/><circle cx="16" cy="16" r="1" fill="currentColor"/></svg>,
  send:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  close:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
};

export default function TraderDash() {
  const { lang, isAr } = useLang();
  const T = TR[lang];
  const nav = useNavigate();
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([orderAPI.getMine({ limit: 10 }), orderAPI.getAnalytics()])
      .then(([o, a]) => { setOrders(o.data.date.orders || []); setAnalytics(a.data.date); })
      .catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300}}><span className="spinner" style={{width:32,height:32}} /></div>;

  const totalSpent = orders.filter(o=>o.status==="completed").reduce((s,o) => s+o.totalPrice,0);
  const monthlyOrders = (analytics?.monthlyOrders||[]).map(r => ({
    name: MONTHS[(r._id?.month||1)-1], Orders: r.count, Spent: r.revenue
  }));
  const orderStatus = (analytics?.ordersByStatus||[]).map(s => ({ name: s._id, value: s.count }));

  const navCards = [
    { label:"Marketplace", sub:"Browse & buy crops", to:"/dashboard/marketplace", color:"#4caf50", icon:Ic.market },
    { label:"My Orders",   sub:"Track your orders",  to:"/dashboard/orders",      color:"#42a5f5", icon:Ic.orders },
    { label:"Analytics",   sub:"Spending insights",  to:"/dashboard/analytics",   color:"#ff9800", icon:Ic.chart },
    { label:"Chat",        sub:"Message farmers",    to:"/dashboard/chat",        color:"#ab47bc", icon:Ic.chat },
  ];

  return (
    <div className="fade-up">
      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
        {[
          {label:"Total Orders", value: orders.length,                                             icon:Ic.orders,  color:"blue"},
          {label:"Completed",    value: orders.filter(o=>o.status==="completed").length,            icon:Ic.check,   color:"green"},
          {label:"Pending",      value: orders.filter(o=>o.status==="pending").length,              icon:Ic.pending, color:"orange"},
          {label:"Total Spent",  value: `EGP ${totalSpent.toLocaleString()}`,                       icon:Ic.money,   color:"red"},
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div><div className="stat-label">{s.label}</div><div className="stat-value" style={{fontSize: typeof s.value==="string"?18:26}}>{s.value}</div></div>
            <div className={`stat-icon ${s.color}`}><span style={{width:22,height:22}}>{s.icon}</span></div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:20}}>
        <div className="card">
          <div className="card-header"><div className="card-title">Monthly Orders</div></div>
          {monthlyOrders.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyOrders}>
                <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
                <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
                <Bar dataKey="Orders" fill="#42a5f5" radius={[4,4,0,0]} />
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

      {/* Navigation Cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12,marginBottom:20}}>
        {navCards.map(c => (
          <div key={c.to} className="card" style={{cursor:"pointer",borderLeft:`3px solid ${c.color}`,padding:"18px 22px",display:"flex",alignItems:"center",gap:16,transition:"transform .15s,box-shadow .15s"}}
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

      {/* Recent Orders */}
      {orders.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Orders</div>
            <button className="btn btn-ghost btn-sm" onClick={() => nav("/dashboard/orders")}>View All</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Crop</th><th>Qty</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {orders.slice(0,5).map(o => (
                  <tr key={o._id}>
                    <td style={{fontWeight:600}}>{o.cropNameSnapshot || o.farmerCrop?.name || "—"}</td>
                    <td>{o.quantity}</td>
                    <td style={{color:"var(--accent)",fontWeight:700}}>EGP {o.totalPrice?.toLocaleString()}</td>
                    <td><span className={`badge ${STATUS_COLOR[o.status]||"badge-neutral"}`}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
