import React, { useState, useEffect } from "react";
import { notifAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";

const BellIcon     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:18,height:18}}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;
const CheckIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="20 6 9 17 4 12"/></svg>;
const TrashIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const CartIcon     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>;
const CheckCircle  = () => <svg viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" style={{width:16,height:16}}><polyline points="20 6 9 17 4 12"/></svg>;
const XCircle      = () => <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" style={{width:16,height:16}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const CreditCard   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;
const AlertTriangle= () => <svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" style={{width:16,height:16}}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const PlusCircle   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>;
const PackageIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;
const Trash2Icon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const MessageIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
const NoCircle     = () => <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" style={{width:16,height:16}}><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>;

const TYPE_CONFIG = {
  new_order:               { cls: "badge-info",      Icon: CartIcon },
  order_accepted:          { cls: "badge-success",   Icon: CheckCircle },
  order_rejected:          { cls: "badge-danger",    Icon: XCircle },
  order_completed:         { cls: "badge-success",   Icon: CheckCircle },
  order_cancelled:         { cls: "badge-danger",    Icon: XCircle },
  order_status_updated:    { cls: "badge-info",      Icon: PackageIcon },
  payment:                 { cls: "badge-warning",   Icon: CreditCard },
  product_rejected:        { cls: "badge-danger",    Icon: NoCircle },
  new_admin_product:       { cls: "badge-info",      Icon: PlusCircle },
  low_stock:               { cls: "badge-warning",   Icon: AlertTriangle },
  product_sold_out:        { cls: "badge-suspended", Icon: PackageIcon },
  product_removed_by_admin:{ cls: "badge-danger",    Icon: Trash2Icon },
  new_message:             { cls: "badge-neutral",   Icon: MessageIcon },
  new_complaint:           { cls: "badge-warning",   Icon: AlertTriangle },
};

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return new Date(date).toLocaleDateString();
}

export default function NotificationsPage() {
  const { lang, isAr } = useLang();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread]   = useState(0);
  const [pages, setPages]     = useState(1);
  const [page, setPage]       = useState(1);
  const [loading, setLoading] = useState(true);

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const { data } = await notifAPI.getAll({ page: p, limit: 20 });
      setNotifications(data.date.notifications || []);
      const serverUnread = data.date.unread || 0;
      setUnread(serverUnread);
      // Sync sidebar badge with server value
      if (typeof window.__notifSetUnread === "function") window.__notifSetUnread(serverUnread);
      setPages(data.date.pages || 1);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(page); }, [page]);

  const markAllRead = async () => {
    await notifAPI.readAll();
    setNotifications(n => n.map(x => ({...x, isRead: true})));
    setUnread(0);
    if (typeof window.__notifSetUnread === "function") window.__notifSetUnread(0);
  };

  const markRead = async (id) => {
    // Only decrement if actually unread
    const notif = notifications.find(x => x._id === id);
    if (!notif || notif.isRead) return;
    await notifAPI.readOne(id);
    setNotifications(n => n.map(x => x._id===id ? {...x, isRead:true} : x));
    setUnread(u => Math.max(0, u - 1));
    // Decrement the sidebar badge by 1
    if (typeof window.__notifDecrementUnread === "function") window.__notifDecrementUnread();
  };

  const deleteNotif = async (e, id) => {
    e.stopPropagation();
    try {
      const notif = notifications.find(x => x._id === id);
      await notifAPI.deleteOne(id);
      setNotifications(n => n.filter(x => x._id !== id));
      // If it was unread, also decrement
      if (notif && !notif.isRead) {
        setUnread(u => Math.max(0, u - 1));
        if (typeof window.__notifDecrementUnread === "function") window.__notifDecrementUnread();
      }
    } catch {}
  };

  const deleteAllRead = async () => {
    if (!window.confirm(isAr ? 'حذف كل الإشعارات المقروءة؟' : 'Delete all read notifications?')) return;
    try {
      await notifAPI.deleteRead();
      setNotifications(n => n.filter(x => !x.isRead));
    } catch {}
  };

  const hasRead = notifications.some(n => n.isRead);

  return (
    <div className="fade-up" style={{maxWidth:700}}>
      <div className="section-header">
        <div className="section-title">
          {isAr ? `الإشعارات (${unread} غير مقروء)` : `Notifications (${unread} unread)`}
        </div>
        <div style={{display:'flex',gap:8}}>
          {unread > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={markAllRead}>
              <CheckIcon /> {isAr ? 'تعليم الكل مقروء' : 'Mark all read'}
            </button>
          )}
          {hasRead && (
            <button className="btn btn-ghost btn-sm" style={{color:'var(--danger)'}} onClick={deleteAllRead}>
              <TrashIcon /> {isAr ? 'حذف المقروءة' : 'Delete read'}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{textAlign:"center",padding:60}}><span className="spinner" style={{width:32,height:32,margin:"0 auto"}} /></div>
      ) : notifications.length === 0 ? (
        <div className="card" style={{textAlign:"center",padding:60}}>
          <div style={{opacity:0.3,marginBottom:12,display:"flex",justifyContent:"center"}}><BellIcon /></div>
          <div style={{color:"var(--text-3)",fontWeight:600,marginBottom:4}}>{isAr ? 'لا توجد إشعارات' : 'No notifications yet'}</div>
          <div style={{color:"var(--text-4)",fontSize:12}}>{isAr ? 'ستظهر إشعاراتك هنا عند وصولها' : "You're all caught up"}</div>
        </div>
      ) : (
        <div className="card" style={{padding:0,overflow:"hidden"}}>
          {notifications.map(n => {
            const cfg = TYPE_CONFIG[n.type] || { cls: "badge-neutral", Icon: BellIcon };
            const IconComp = cfg.Icon;
            return (
              <div
                key={n._id}
                onClick={() => markRead(n._id)}
                style={{
                  padding:"14px 18px",
                  borderBottom:"1px solid var(--border)",
                  background: n.isRead ? "transparent" : "var(--accent-glow)",
                  cursor: n.isRead ? "default" : "pointer",
                  display:"flex", alignItems:"flex-start", gap:12,
                  transition:"background .2s",
                }}
              >
                <div style={{
                  width:36,height:36,borderRadius:"50%",flexShrink:0,
                  background: n.isRead ? "var(--bg-input)" : "var(--accent)",
                  display:"flex",alignItems:"center",justifyContent:"center",
                }}>
                  <IconComp />
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}>
                    <div style={{fontWeight: n.isRead ? 500 : 700, fontSize:14}}>{n.title}</div>
                    <div style={{display:'flex',alignItems:'center',gap:6,flexShrink:0}}>
                      <span style={{fontSize:11,color:"var(--text-4)"}}>{timeAgo(n.createdAt)}</span>
                      <button
                        onClick={e => deleteNotif(e, n._id)}
                        style={{background:'none',border:'none',cursor:'pointer',color:'var(--text-4)',padding:'2px 4px',borderRadius:4,display:'flex',alignItems:'center'}}
                        title={isAr ? 'حذف' : 'Delete'}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                  <div style={{fontSize:13,color:"var(--text-3)",marginTop:3,lineHeight:1.5}}>{n.body}</div>
                  <div style={{marginTop:6,display:'flex',gap:6,alignItems:'center'}}>
                    <span className={`badge ${cfg.cls}`} style={{fontSize:10}}>{n.type?.replace(/_/g," ")}</span>
                    {!n.isRead && <span style={{fontSize:10,color:"var(--accent)",fontWeight:700}}>NEW</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
          {[...Array(pages)].map((_,i) => <button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={() => setPage(i+1)}>{i+1}</button>)}
          <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>›</button>
        </div>
      )}
    </div>
  );
}
