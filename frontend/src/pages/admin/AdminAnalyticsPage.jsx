import React, { useState, useEffect } from "react";
import { adminAPI } from "../../services/api";
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const COLORS  = ["#4caf50","#42a5f5","#ff9800","#ef5350","#ab47bc","#26a69a"];

const Ic = {
  revenue:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  orders:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>,
  users:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  chart:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  crops:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>,
  percent:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>,
  refresh:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
  fee:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
};

function StatCard({ label, value, icon, color, sub }) {
  const colorMap = { green:"#4caf50", blue:"#42a5f5", orange:"#ff9800", red:"#ef5350", purple:"#ab47bc", teal:"#26a69a" };
  const c = colorMap[color] || color;
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value" style={{fontSize:typeof value==="string" && value.length>6?18:26}}>{value}</div>
        {sub && <div style={{fontSize:11,color:"var(--text-4)",marginTop:2}}>{sub}</div>}
      </div>
      <div style={{width:42,height:42,borderRadius:12,background:`${c}18`,display:"flex",alignItems:"center",justifyContent:"center",color:c,flexShrink:0}}>
        <span style={{width:20,height:20}}>{icon}</span>
      </div>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast]     = useState(null);

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const load = async () => {
    setLoading(true);
    try {
      const an = await adminAPI.getAnalytics();
      setData(an.data?.date || an.data?.data || {});
    } catch { showToast("Failed to load analytics", "error"); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300}}>
      <span className="spinner" style={{width:32,height:32}} />
    </div>
  );

  const totalRevenue   = data?.totalRevenue   || 0;
  const adminEarnings  = data?.adminEarnings  || 0;
  const totalOrders    = data?.totalOrders    || 0;
  const totalUsers     = data?.totalUsers     || 0;
  const totalCrops     = data?.totalCrops     || 0;
  const completionRate = data?.completionRate || 0;

  const monthlyRevenue = (data?.monthlyRevenue || []).map(r => ({
    name: MONTHS[(r._id?.month||r.month||1)-1],
    Revenue: r.revenue || r.total || 0,
    Orders: r.count || 0,
  }));

  const ordersByStatus = (data?.ordersByStatus || []).map(s => ({ name: s._id, value: s.count }));
  const usersByRole    = (data?.usersByRole    || []).map(r => ({ name: r._id, value: r.count }));
  const cropsByStatus  = (data?.cropsByStatus  || []).map(s => ({ name: s._id, value: s.count }));

  const monthlyAdminFees = (data?.monthlyRevenue || []).map(r => ({
    name: MONTHS[(r._id?.month||r.month||1)-1],
    Fees: r.adminFee || r.fees || 0,
  }));

  const hasNoChartData = monthlyRevenue.length === 0 && ordersByStatus.length === 0;

  const placeholderMonthlyRevenue = MONTHS.slice(0,6).map(name => ({ name, Revenue: 0, Orders: 0 }));
  const placeholderOrderStatus    = [{name:"pending",value:1},{name:"completed",value:1},{name:"cancelled",value:1}];
  const placeholderUsersByRole    = [{name:"farmer",value:1},{name:"trader",value:1}];
  const placeholderCropsByStatus  = [{name:"available",value:1},{name:"sold_out",value:1}];
  const placeholderAdminFees      = MONTHS.slice(0,6).map(name => ({ name, Fees: 0 }));

  const chartMonthlyRevenue = monthlyRevenue.length  > 0 ? monthlyRevenue  : placeholderMonthlyRevenue;
  const chartOrdersByStatus = ordersByStatus.length  > 0 ? ordersByStatus  : placeholderOrderStatus;
  const chartUsersByRole    = usersByRole.length     > 0 ? usersByRole     : placeholderUsersByRole;
  const chartCropsByStatus  = cropsByStatus.length   > 0 ? cropsByStatus   : placeholderCropsByStatus;
  const chartAdminFees      = monthlyAdminFees.length > 0 ? monthlyAdminFees : placeholderAdminFees;

  return (
    <div className="fade-up">
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,
          background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header" style={{marginBottom:20}}>
        <div className="section-title" style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{width:20,height:20,color:"var(--accent)"}}>{Ic.chart}</span>
          Platform Analytics
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load} style={{display:"flex",alignItems:"center",gap:6}}>
          <span style={{width:14,height:14}}>{Ic.refresh}</span> Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
        <StatCard label="Total Revenue"   value={`EGP ${totalRevenue.toLocaleString()}`}  icon={Ic.revenue} color="green"  />
        <StatCard label="Admin Earnings"  value={`EGP ${adminEarnings.toLocaleString()}`} icon={Ic.fee}     color="blue"   />
        <StatCard label="Total Orders"    value={totalOrders}                              icon={Ic.orders}  color="orange" />
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
        <StatCard label="Total Users"     value={totalUsers}                               icon={Ic.users}   color="purple" />
        <StatCard label="Total Crops"     value={totalCrops}                               icon={Ic.crops}   color="teal"   />
        <StatCard label="Completion Rate" value={`${Number(completionRate).toFixed(1)}%`}  icon={Ic.percent} color="green"  />
      </div>

      {/* Monthly Revenue + Orders by Status */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:16}}>
        <div className="card">
          <div className="card-header"><div className="card-title">Monthly Revenue</div></div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartMonthlyRevenue}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#4caf50" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#4caf50" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
              <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
              <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}}
                formatter={v => [`EGP ${v.toLocaleString()}`, "Revenue"]} />
              <Area type="monotone" dataKey="Revenue" stroke="#4caf50" fill="url(#revGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Orders by Status</div></div>
          <>
            {ordersByStatus.length === 0 && (
              <div style={{textAlign:"center",fontSize:11,color:"var(--text-4)",padding:"4px 8px"}}>No data yet — showing placeholder</div>
            )}
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={chartOrdersByStatus} cx="50%" cy="50%" innerRadius={40} outerRadius={68} dataKey="value"
                  label={({percent}) => ordersByStatus.length > 0 ? `${(percent*100).toFixed(0)}%` : ""} labelLine={false}>
                  {chartOrdersByStatus.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} opacity={ordersByStatus.length === 0 ? 0.3 : 1} />)}
                </Pie>
                <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
              </PieChart>
            </ResponsiveContainer>
            {ordersByStatus.length > 0 && (
              <div style={{display:"flex",flexWrap:"wrap",gap:"6px 16px",padding:"0 8px 8px"}}>
                {chartOrdersByStatus.map((s,i) => (
                  <div key={s.name} style={{display:"flex",alignItems:"center",gap:5}}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:COLORS[i%COLORS.length]}} />
                    <span style={{fontSize:11,color:"var(--text-3)",textTransform:"capitalize"}}>{s.name}</span>
                    <span style={{fontSize:11,fontWeight:700}}>{s.value}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        </div>
      </div>

      {/* Monthly Orders Volume + Admin Fees */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <div className="card">
          <div className="card-header"><div className="card-title">Monthly Orders Volume</div></div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartMonthlyRevenue}>
              <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
              <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
              <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
              <Bar dataKey="Orders" fill="#42a5f5" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Admin Fees Over Time</div></div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={chartAdminFees}>
              <XAxis dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} />
              <YAxis tick={{fontSize:11,fill:"var(--text-3)"}} />
              <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}}
                formatter={v => [`EGP ${v}`, "Fees"]} />
              <Line type="monotone" dataKey="Fees" stroke="#ff9800" strokeWidth={2} dot={{r:4,fill:"#ff9800"}} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Users & Crops breakdown */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <div className="card">
          <div className="card-header"><div className="card-title">Users by Role</div></div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartUsersByRole} layout="vertical">
              <XAxis type="number" tick={{fontSize:11,fill:"var(--text-3)"}} />
              <YAxis type="category" dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} width={60} />
              <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
              <Bar dataKey="value" radius={[0,4,4,0]}>
                {chartUsersByRole.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Crops by Status</div></div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartCropsByStatus} layout="vertical">
              <XAxis type="number" tick={{fontSize:11,fill:"var(--text-3)"}} />
              <YAxis type="category" dataKey="name" tick={{fontSize:11,fill:"var(--text-3)"}} width={70} />
              <Tooltip contentStyle={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:8}} />
              <Bar dataKey="value" radius={[0,4,4,0]}>
                {chartCropsByStatus.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {hasNoChartData && (
        <div style={{textAlign:"center",padding:"12px 0 4px",color:"var(--text-4)",fontSize:12,fontStyle:"italic"}}>
          Charts show placeholder shapes — real data will appear once orders are processed.
        </div>
      )}
    </div>
  );
}
