import React, { useState, useEffect, useCallback } from "react";
import { usageAnalyticsAPI } from "../../services/api";

const BarChartIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:18,height:18}}>
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
  </svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:15,height:15}}>
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);
const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);

function fmtDuration(minutes) {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// Hour-bucket label for a given minute count
function hourBucket(minutes) {
  const h = Math.ceil(minutes / 60);
  return h <= 1 ? "< 1 Hour" : `${Math.floor(minutes / 60)} Hour${Math.floor(minutes / 60) !== 1 ? "s" : ""}`;
}

const HOUR_FILTERS = [
  { label: "All", min: undefined, max: undefined },
  { label: "< 1 Hour", min: 0, max: 0 },
  { label: "1 Hour", min: 1, max: 1 },
  { label: "2 Hours", min: 2, max: 2 },
  { label: "3+ Hours", min: 3, max: undefined },
];

export default function AdminUsageAnalyticsPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [hourFilter, setHourFilter] = useState(0); // index into HOUR_FILTERS
  const [toast, setToast] = useState(null);

  const showMsg = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const hf = HOUR_FILTERS[hourFilter];
      const { data } = await usageAnalyticsAPI.getAll({
        search: search || undefined,
        role: role || undefined,
        minHours: hf.min,
        maxHours: hf.max,
      });
      setRecords(data.date || []);
    } catch (e) {
      showMsg("Failed to load analytics", "error");
    }
    setLoading(false);
  }, [search, role, hourFilter]);

  useEffect(() => { load(); }, [load]);

  const totalUsers = records.length;
  const totalMinutes = records.reduce((s, r) => s + (r.sessionMinutes || 0), 0);
  const avgMinutes = totalUsers > 0 ? Math.round(totalMinutes / totalUsers) : 0;

  return (
    <div className="fade-up">
      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,padding:"12px 20px",borderRadius:10,background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",fontWeight:600,boxShadow:"0 4px 20px rgba(0,0,0,.3)"}}>
          {toast.msg}
        </div>
      )}

      <div className="section-header">
        <div className="section-title" style={{display:"flex",alignItems:"center",gap:8}}>
          <BarChartIcon /> Usage Analytics (This Week)
        </div>
        <span style={{fontSize:12,color:"var(--text-3)"}}>Records auto-delete after 1 week</span>
      </div>

      {/* Summary cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
        {[
          { label: "Active Users", value: totalUsers },
          { label: "Total Usage", value: fmtDuration(totalMinutes) },
          { label: "Avg Per User", value: fmtDuration(avgMinutes) },
        ].map(({ label, value }) => (
          <div key={label} className="card" style={{padding:"16px 20px",textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:800,color:"var(--accent)"}}>{value}</div>
            <div style={{fontSize:12,color:"var(--text-3)",marginTop:4}}>{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16,alignItems:"center"}}>
        <div className="search-bar" style={{flex:1,minWidth:200}}>
          <SearchIcon />
          <input
            placeholder="Search by name or role…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={role} onChange={e => setRole(e.target.value)}>
          <option value="">All Roles</option>
          <option value="farmer">Farmer</option>
          <option value="trader">Trader</option>
        </select>
        {/* Hour bucket filter */}
        <div style={{display:"flex",gap:4}}>
          {HOUR_FILTERS.map((hf, i) => (
            <button
              key={i}
              className={`btn btn-sm ${hourFilter === i ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setHourFilter(i)}
              style={{padding:"4px 10px",fontSize:12}}
            >
              {hf.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{textAlign:"center",padding:40}}><span className="spinner" style={{width:28,height:28,margin:"0 auto"}} /></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>User</th>
                  <th>Role</th>
                  <th>Usage This Week</th>
                  <th>Duration Bucket</th>
                  <th>Week Start</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r, i) => (
                  <tr key={r._id}>
                    <td style={{color:"var(--text-4)",fontSize:12}}>{i + 1}</td>
                    <td style={{fontWeight:600}}>{r.userName || "Unknown"}</td>
                    <td><span className={`badge badge-${r.userRole}`}>{r.userRole}</span></td>
                    <td>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <ClockIcon />
                        <span style={{fontWeight:700,color:"var(--accent)"}}>{fmtDuration(r.sessionMinutes || 0)}</span>
                        <span style={{fontSize:11,color:"var(--text-4)",marginLeft:4}}>({r.sessionMinutes || 0} min)</span>
                        {/* Progress bar */}
                        <div style={{flex:1,height:6,background:"var(--bg-input)",borderRadius:3,overflow:"hidden",maxWidth:80}}>
                          <div style={{height:"100%",background:"var(--accent)",borderRadius:3,width:`${Math.min(100, (r.sessionMinutes / 480) * 100)}%`}} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral" style={{fontSize:11}}>{hourBucket(r.sessionMinutes || 0)}</span>
                    </td>
                    <td style={{color:"var(--text-3)",fontSize:12}}>{new Date(r.weekStart).toLocaleDateString()}</td>
                  </tr>
                ))}
                {!loading && records.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{textAlign:"center",padding:40}}>
                      <div style={{opacity:0.3,marginBottom:8}}><BarChartIcon /></div>
                      <div style={{color:"var(--text-3)"}}>No usage data available for this week</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
