import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const COLORS  = ["#4caf50","#42a5f5","#ff9800","#ef5350","#ab47bc","#26c6da"];

const StatCard = ({ label, value, sub, color, icon }) => (
  <div className="stat-card">
    <div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
    <div className={`stat-icon ${color}`}>{icon}</div>
  </div>
);

const Icons = {
  users:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>,
  orders:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>,
  money:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  farmer:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>,
  trader:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  earnings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>,
};

export default function AdminDashboard() {
  const { lang, isAr } = useLang();
  const T = TR[lang];
  const nav = useNavigate();
  const [data, setData]  = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminAPI.dashboard(), adminAPI.getAnalytics()])
      .then(([d, a]) => { setData(d.data.date); setAnalytics(a.data.date); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300}}><span className="spinner" style={{width:32,height:32}} /></div>;
  if (!data) return <div className="alert alert-error">Failed to load dashboard</div>;

  const revenueChartData = (analytics?.revenueByMonth || []).map(r => ({
    name: MONTHS[(r._id.month - 1)],
    Revenue: r.revenue,
    Commission: r.adminFee,
  }));

  const payMethodData = (analytics?.paymentMethods || []).map(m => ({
    name: m._id?.toUpperCase() || "Unknown",
    value: m.count,
  }));

  const orderStatusData = (analytics?.ordersByStatus || []).map(s => ({
    name: s._id?.charAt(0).toUpperCase() + s._id?.slice(1),
    value: s.count,
  }));

  return (
    <div className="fade-up">
      {/* Stats */}
      <div className="stats-grid">
        <StatCard label="Total Users" value={data.totalUsers} sub={`${data.activeFarmers} farmers · ${data.activeTraders} traders`} color="green" icon={Icons.users} />
        <StatCard label="Total Orders" value={data.totalOrders} sub={`${data.pendingOrders} pending`} color="blue" icon={Icons.orders} />
        <StatCard label="Total Revenue" value={`EGP ${(data.totalRevenue||0).toLocaleString()}`} color="orange" icon={Icons.money} />
        <StatCard label="Admin Earnings" value={`EGP ${(data.adminEarnings||0).toLocaleString()}`} sub="Commission collected" color="red" icon={Icons.earnings} />
        <StatCard label="Active Farmers" value={data.activeFarmers} color="green" icon={Icons.farmer} />
        <StatCard label="Active Traders" value={data.activeTraders} color="blue" icon={Icons.trader} />
      </div>

      {/* Revenue Chart */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:16}}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Revenue & Commission</div>
          </div>
          {revenueChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={revenueChartData}>
                <XAxis dataKey="name" tick={{fontSize:12,fill:"var(--text-3)"}} />
                <YAxis tick={{fontSize:12,fill:"var(--text-3)"}} />
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
                <Legend />
                <Bar dataKey="Revenue" fill="#4caf50" radius={[4,4,0,0]} />
                <Bar dataKey="Commission" fill="#42a5f5" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:40}}>No revenue data yet</p>}
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Payment Methods</div></div>
          {payMethodData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={payMethodData} cx="50%" cy="50%" innerRadius={45} outerRadius={72} dataKey="value"
                    label={({name,percent}) => `${(percent*100).toFixed(0)}%`} labelLine={false}>
                    {payMethodData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}}
                    formatter={(value, name) => {
                      const item = (analytics?.paymentMethods||[]).find(m => m._id?.toUpperCase()===name);
                      return [`${value} orders${item ? ` · EGP ${item.total?.toLocaleString()}` : ""}`, name];
                    }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{display:"flex",flexWrap:"wrap",gap:"6px 16px",padding:"0 8px 8px",justifyContent:"center"}}>
                {payMethodData.map((m,i) => (
                  <div key={m.name} style={{display:"flex",alignItems:"center",gap:5}}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:COLORS[i%COLORS.length]}} />
                    <span style={{fontSize:11,color:"var(--text-3)",textTransform:"capitalize"}}>{m.name}</span>
                    <span style={{fontSize:11,fontWeight:700}}>{m.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : <p style={{textAlign:"center",color:"var(--text-3)",padding:40}}>No payment data yet</p>}
        </div>
      </div>

      {/* Navigation Cards — 3 per row */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginTop:4}}>
        {[
          { label:"Users",          sub:"Manage all users",         to:"/dashboard/admin/users",       color:"#4caf50",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#4caf50"}}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg> },
          { label:"Orders",         sub:"View & manage orders",     to:"/dashboard/admin/orders",      color:"#42a5f5",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#42a5f5"}}><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg> },
          { label:"Payments",       sub:"Payment records",          to:"/dashboard/admin/payments",    color:"#ff9800",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#ff9800"}}><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> },
          { label:"Official Market",sub:"Product catalog",          to:"/dashboard/admin/marketplace", color:"#ab47bc",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#ab47bc"}}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
          { label:"Farmer Market",  sub:"Farmer listings",          to:"/dashboard/admin/farmer-market",color:"#26c6da",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#26c6da"}}><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg> },
          { label:"Complaints",     sub:"User complaints",          to:"/dashboard/admin/complaints",  color:"#ef5350",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#ef5350"}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> },
          { label:"Analytics",      sub:"Platform statistics",      to:"/dashboard/admin/analytics",         color:"#66bb6a",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#66bb6a"}}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
          { label:"Usage Analytics",sub:"Session tracking",         to:"/dashboard/admin/usage-analytics",color:"#ffa726",
            icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:28,height:28,color:"#ffa726"}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        ].map(l => (
          <div key={l.to} className="card" style={{cursor:"pointer",borderLeft:`3px solid ${l.color}`,padding:"16px 20px",display:"flex",alignItems:"center",gap:14,transition:"transform .15s,box-shadow .15s"}}
            onClick={() => nav(l.to)}
            onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 6px 20px rgba(0,0,0,.12)";}}
            onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="";}}>
            <div style={{flexShrink:0}}>{l.icon}</div>
            <div>
              <div style={{fontWeight:700,fontSize:14}}>{l.label}</div>
              <div style={{fontSize:12,color:"var(--text-3)",marginTop:2}}>{l.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
