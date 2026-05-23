import React, { useState, useEffect } from "react";
import { orderAPI, farmerCropAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const COLORS  = ["#4caf50","#42a5f5","#ff9800","#ef5350","#ab47bc"];

/* ─── Icons ─────────────────────────────────────────── */
const Ic = {
  chart:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  orders:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  pending: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  money:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  crops:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>,
  star:    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  trend:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
};

/* ─── Farmer-specific Analytics ─────────────────────── */
function FarmerAnalytics({ analytics, cropAn }) {
  const monthlyOrders = (analytics?.monthlyOrders||[]).map(r => ({
    name: MONTHS[(r._id?.month||1)-1], Orders: r.count, Revenue: r.revenue,
  }));
  const revenueByMonth = (analytics?.revenueByMonth||[]).map(r => ({
    name: MONTHS[(r._id?.month||1)-1], Amount: r.total,
  }));
  const ordersByStatus = (analytics?.ordersByStatus||[]).map(s => ({ name: s._id, value: s.count }));

  const totalOrders     = (analytics?.ordersByStatus||[]).reduce((s,x) => s+x.count, 0);
  const completedOrders = (analytics?.ordersByStatus||[]).find(s=>s._id==="completed")?.count || 0;
  const pendingOrders   = (analytics?.ordersByStatus||[]).find(s=>s._id==="pending")?.count || 0;
  const totalEarnings   = (analytics?.revenueByMonth||[]).reduce((s,r) => s+(r.total||0), 0);

  return (
    <>
      {/* Summary Cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
        {[
          { label:"Total Orders",      value: totalOrders,                              icon:Ic.orders,  color:"blue"   },
          { label:"Completed Orders",  value: completedOrders,                          icon:Ic.check,   color:"green"  },
          { label:"Pending Orders",    value: pendingOrders,                            icon:Ic.pending, color:"orange" },
          { label:"Total Earnings",    value: `EGP ${totalEarnings.toLocaleString()}`,  icon:Ic.money,   color:"green"  },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{fontSize:typeof s.value==="string"?18:28}}>{s.value}</div>
            </div>
            <div className={`stat-icon ${s.color}`}><span style={{width:20,height:20}}>{s.icon}</span></div>
          </div>
        ))}
      </div>

      {/* Crop Stats */}
      {cropAn && (
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
          {[
            { label:"Total Crops Listed", value: cropAn.totalCrops,      color:"#4caf50" },
            { label:"Active Listings",    value: cropAn.availableCrops,   color:"#42a5f5" },
            { label:"Crop Orders Filled", value: cropAn.totalOrders,      color:"#ff9800" },
          ].map(s => (
            <div key={s.label} className="card" style={{padding:"20px 24px",display:"flex",alignItems:"center",gap:16}}>
              <div style={{width:44,height:44,borderRadius:12,background:`${s.color}18`,display:"flex",alignItems:"center",justifyContent:"center",color:s.color,flexShrink:0}}>
                <span style={{width:22,height:22}}>{Ic.crops}</span>
              </div>
              <div>
                <div style={{fontSize:28,fontWeight:900,color:s.color,lineHeight:1}}>{s.value}</div>
                <div style={{fontSize:12,color:"var(--text-3)",marginTop:4}}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:16}}>
        <div className="card">
          <div className="card-header"><div className="card-title">Monthly Orders</div></div>
          {monthlyOrders.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyOrders}>
                <defs>
                  <linearGradient id="ordersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4caf50" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4caf50" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
                <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
                <Area type="monotone" dataKey="Orders" stroke="#4caf50" fill="url(#ordersGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:40}}>No orders yet</p>}
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Status Breakdown</div></div>
          {ordersByStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={ordersByStatus} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value"
                  label={({name,percent}) => `${(percent*100).toFixed(0)}%`}>
                  {ordersByStatus.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:40}}>No data yet</p>}
        </div>
      </div>

      {/* Status Legend */}
      {ordersByStatus.length > 0 && (
        <div className="card" style={{marginBottom:16,padding:"16px 20px"}}>
          <div style={{display:"flex",gap:20,flexWrap:"wrap"}}>
            {ordersByStatus.map((s,i) => (
              <div key={s.name} style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:10,height:10,borderRadius:"50%",background:COLORS[i%COLORS.length],flexShrink:0}} />
                <span style={{fontSize:13,color:"var(--text-2)",textTransform:"capitalize"}}>{s.name}</span>
                <span style={{fontSize:13,fontWeight:700}}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {revenueByMonth.length > 0 && (
        <div className="card" style={{marginBottom:16}}>
          <div className="card-header"><div className="card-title">Earnings Over Time</div></div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={revenueByMonth}>
              <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
              <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
              <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} formatter={v => [`EGP ${v}`, "Amount"]} />
              <Line type="monotone" dataKey="Amount" stroke="#4caf50" strokeWidth={2} dot={{r:4,fill:"#4caf50"}} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
}

/* ─── Trader-specific Analytics ─────────────────────── */
function TraderAnalytics({ analytics }) {
  const monthlyOrders = (analytics?.monthlyOrders||[]).map(r => ({
    name: MONTHS[(r._id?.month||1)-1], Orders: r.count, Revenue: r.revenue,
  }));
  const revenueByMonth = (analytics?.revenueByMonth||[]).map(r => ({
    name: MONTHS[(r._id?.month||1)-1], Amount: r.total,
  }));
  const ordersByStatus = (analytics?.ordersByStatus||[]).map(s => ({ name: s._id, value: s.count }));

  const totalOrders     = (analytics?.ordersByStatus||[]).reduce((s,x) => s+x.count, 0);
  const completedOrders = (analytics?.ordersByStatus||[]).find(s=>s._id==="completed")?.count || 0;
  const pendingOrders   = (analytics?.ordersByStatus||[]).find(s=>s._id==="pending")?.count || 0;
  const completionRate  = totalOrders > 0 ? ((completedOrders / totalOrders) * 100).toFixed(1) : 0;

  return (
    <>
      {/* Summary Cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
        {[
          { label:"Total Orders",    value: totalOrders,          icon:Ic.orders,  color:"blue"   },
          { label:"Completed",       value: completedOrders,      icon:Ic.check,   color:"green"  },
          { label:"Pending",         value: pendingOrders,        icon:Ic.pending, color:"orange" },
          { label:"Completion Rate", value: `${completionRate}%`, icon:Ic.trend,   color:"green"  },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{fontSize:typeof s.value==="string"?20:28}}>{s.value}</div>
            </div>
            <div className={`stat-icon ${s.color}`}><span style={{width:20,height:20}}>{s.icon}</span></div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:16}}>
        <div className="card">
          <div className="card-header"><div className="card-title">Monthly Orders</div></div>
          {monthlyOrders.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyOrders}>
                <defs>
                  <linearGradient id="traderOrdersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#42a5f5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#42a5f5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
                <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
                <Area type="monotone" dataKey="Orders" stroke="#42a5f5" fill="url(#traderOrdersGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:40}}>No orders yet</p>}
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Status Breakdown</div></div>
          {ordersByStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={ordersByStatus} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value"
                  label={({name,percent}) => `${(percent*100).toFixed(0)}%`}>
                  {ordersByStatus.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:40}}>No data yet</p>}
        </div>
      </div>

      {/* Status Legend */}
      {ordersByStatus.length > 0 && (
        <div className="card" style={{marginBottom:16,padding:"16px 20px"}}>
          <div style={{display:"flex",gap:20,flexWrap:"wrap"}}>
            {ordersByStatus.map((s,i) => (
              <div key={s.name} style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:10,height:10,borderRadius:"50%",background:COLORS[i%COLORS.length],flexShrink:0}} />
                <span style={{fontSize:13,color:"var(--text-2)",textTransform:"capitalize"}}>{s.name}</span>
                <span style={{fontSize:13,fontWeight:700}}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {revenueByMonth.length > 0 && (
        <div className="card" style={{marginBottom:16}}>
          <div className="card-header"><div className="card-title">Spending Over Time</div></div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={revenueByMonth}>
              <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
              <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
              <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} formatter={v => [`EGP ${v}`, "Amount"]} />
              <Line type="monotone" dataKey="Amount" stroke="#42a5f5" strokeWidth={2} dot={{r:4,fill:"#42a5f5"}} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN EXPORT
═══════════════════════════════════════════════════════ */
export default function AnalyticsPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [cropAn, setCropAn] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const promises = [orderAPI.getAnalytics()];
    if (user?.role === "farmer") promises.push(farmerCropAPI.getAnalytics());
    Promise.all(promises)
      .then(([oa, ca]) => {
        setAnalytics(oa.data.date);
        if (ca) setCropAn(ca.data.date);
      })
      .catch(console.error).finally(() => setLoading(false));
  }, [user]);

  if (loading) return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300}}>
      <span className="spinner" style={{width:32,height:32}} />
    </div>
  );

  return (
    <div className="fade-up">
      <div className="section-header" style={{marginBottom:20}}>
        <div className="section-title" style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{width:20,height:20,color:"var(--accent)"}}>{Ic.chart}</span>
          Analytics & Statistics
        </div>
      </div>

      {user?.role === "farmer" ? (
        <FarmerAnalytics analytics={analytics} cropAn={cropAn} />
      ) : (
        <TraderAnalytics analytics={analytics} />
      )}
    </div>
  );
}
