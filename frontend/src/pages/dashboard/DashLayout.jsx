import React, { useState, useEffect, useRef, useCallback } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useLang, TR } from "../../context/LanguageContext";
import { notifAPI, usageAnalyticsAPI } from "../../services/api";

const Icons = {
  logo:     <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>,
  dash:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>,
  users:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  orders:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>,
  payment:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  market:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  chat:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  chart:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  profile:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  notif:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  logout:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  sun:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  moon:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  crops:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>,
  menu:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  globe:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  complaint:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  usage:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>,
  bot:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><circle cx="8" cy="16" r="1" fill="currentColor"/><circle cx="16" cy="16" r="1" fill="currentColor"/></svg>,
};

export default function DashLayout() {
  const { user, logout } = useAuth();
  const { isDark, toggle } = useTheme();
  const { lang, switchLang, isAr } = useLang();
  const T = TR[lang];
  const nav = useNavigate();
  const loc = useLocation();
  const [unread, setUnread] = useState(0);
  const [collapsed, setCollapsed] = useState(false);

  const navsByRole = {
    admin: [
      { label: T.dashboard,      icon: Icons.dash,      to: "/dashboard/admin" },
      { label: T.users,          icon: Icons.users,     to: "/dashboard/admin/users" },
      { label: T.orders,         icon: Icons.orders,    to: "/dashboard/admin/orders" },
      { label: T.payments,       icon: Icons.payment,   to: "/dashboard/admin/payments" },
      { label: T.officialMarket, icon: Icons.market,    to: "/dashboard/admin/marketplace" },
      { label: T.farmerMarket,   icon: Icons.crops,     to: "/dashboard/admin/farmer-market" },
      { label: "Complaints",     icon: Icons.complaint, to: "/dashboard/admin/complaints" },
      { label: "Analytics",      icon: Icons.chart,     to: "/dashboard/admin/analytics" },
      { label: "Usage",          icon: Icons.usage,     to: "/dashboard/admin/usage-analytics" },
    ],
    farmer: [
      { label: T.dashboard,      icon: Icons.dash,      to: "/dashboard/farmer" },
      { label: T.orders,         icon: Icons.orders,    to: "/dashboard/orders" },
      { label: T.analytics,      icon: Icons.chart,     to: "/dashboard/analytics" },
      { label: "My Crops",       icon: Icons.crops,     to: "/dashboard/my-crops" },
      { label: T.officialMarket, icon: Icons.market,    to: "/dashboard/official-market" },
      { label: "Complaints",     icon: Icons.complaint, to: "/dashboard/complaints" },
      { label: "Chat",           icon: Icons.chat,      to: "/dashboard/chat" },
      { label: "Green Trade AI", icon: Icons.bot,       to: "/dashboard/ai" },
    ],
    trader: [
      { label: T.dashboard,      icon: Icons.dash,      to: "/dashboard/trader" },
      { label: T.marketplace,    icon: Icons.market,    to: "/dashboard/marketplace" },
      { label: T.orders,         icon: Icons.orders,    to: "/dashboard/orders" },
      { label: T.analytics,      icon: Icons.chart,     to: "/dashboard/analytics" },
      { label: T.officialMarket, icon: Icons.market,    to: "/dashboard/official-market" },
      { label: "Complaints",     icon: Icons.complaint, to: "/dashboard/complaints" },
      { label: "Chat",           icon: Icons.chat,      to: "/dashboard/chat" },
      { label: "Green Trade AI", icon: Icons.bot,       to: "/dashboard/ai" },
    ],
  };

  const pageTitles = {
    "/dashboard/admin": T.dashboard, "/dashboard/admin/users": T.users,
    "/dashboard/admin/orders": T.orders, "/dashboard/admin/payments": T.payments,
    "/dashboard/admin/marketplace": T.officialMarket, "/dashboard/admin/farmer-market": T.farmerMarket,
    "/dashboard/admin/analytics": "Analytics", "/dashboard/admin/usage-analytics": "Usage Analytics",
    "/dashboard/admin/complaints": "Complaints",
    "/dashboard/farmer": T.dashboard, "/dashboard/trader": T.dashboard,
    "/dashboard/marketplace": T.marketplace, "/dashboard/official-market": T.officialMarket,
    "/dashboard/orders": T.orders, "/dashboard/analytics": T.analytics,
    "/dashboard/chat": T.chat, "/dashboard/profile": T.profile, "/dashboard/notifications": T.notifications,
    "/dashboard/ai": "Green Trade AI",
    "/dashboard/complaints": "Complaints",
    "/dashboard/my-crops": "My Crops",
  };

  const navItems = navsByRole[user?.role] || navsByRole.trader;
  const title = pageTitles[loc.pathname] || T.dashboard;

  // Fetch unread count — refresh on every page navigation
  const fetchUnread = useCallback(async () => {
    if (user?.role === "admin") return; // admin has no notifications
    try {
      const r = await notifAPI.getAll({ limit: 1 });
      setUnread(r.data?.date?.unread || 0);
    } catch {}
  }, [user?.role]);

  useEffect(() => { fetchUnread(); }, [loc.pathname, fetchUnread]);

  // Expose a global decrementUnread so NotificationsPage can call it when marking one read
  useEffect(() => {
    window.__notifDecrementUnread = () => setUnread(u => Math.max(0, u - 1));
    window.__notifSetUnread = (n) => setUnread(n);
    return () => { delete window.__notifDecrementUnread; delete window.__notifSetUnread; };
  }, []);

  useEffect(() => {
    if (!user || !["farmer","trader"].includes(user.role)) return;
    const ping = () => usageAnalyticsAPI.ping({ minutes: 5 }).catch(() => {});
    ping();
    const interval = setInterval(ping, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogout = async () => {
    try { await import("../../services/api").then(m => m.authAPI.logout()); } catch {}
    logout(); nav("/login");
  };

  const initials = user?.userName?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "U";

  return (
    <div className="dash-shell">
      <aside className="sidebar" style={{ width: collapsed ? 60 : "var(--sidebar-w)", transition: "width 0.2s" }}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">{Icons.logo}</div>
          {!collapsed && <span style={{ color: "rgba(255,255,255,0.9)", fontWeight: 700 }}>Green Trade</span>}
        </div>
        <nav className="sidebar-nav">
          {!collapsed && <div className="sidebar-section-label">{isAr ? "التنقل" : "Navigation"}</div>}
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} end={item.to.endsWith("/admin")||item.to.endsWith("/farmer")||item.to.endsWith("/trader")}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} title={collapsed ? item.label : undefined}>
              {item.icon}
              {!collapsed && item.label}
            </NavLink>
          ))}
          {!collapsed && <div className="sidebar-section-label" style={{ marginTop: 16 }}>{isAr ? "الحساب" : "Account"}</div>}
          <NavLink to="/dashboard/profile" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>{Icons.profile}{!collapsed && T.profile}</NavLink>
          {/* Notifications only for farmer and trader */}
          {user?.role !== "admin" && (
            <NavLink to="/dashboard/notifications" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
              {Icons.notif}{!collapsed && T.notifications}
              {unread > 0 && !collapsed && <span className="badge" style={{ marginLeft:"auto", background:"var(--danger)", color:"#fff", fontSize:10, padding:"1px 6px", borderRadius:10 }}>{unread}</span>}
            </NavLink>
          )}
        </nav>
        <div className="sidebar-footer">
          <div className="nav-item" onClick={toggle} style={{ cursor:"pointer" }}>
            <span style={{ width:18,height:18 }}>{isDark ? Icons.sun : Icons.moon}</span>
            {!collapsed && (isDark ? T.lightMode : T.darkMode)}
          </div>
          <div className="nav-item" onClick={switchLang} style={{ cursor:"pointer" }}>
            <span style={{ width:18,height:18 }}>{Icons.globe}</span>
            {!collapsed && (lang === "en" ? "عربي" : "English")}
          </div>
          <div className="nav-item" onClick={handleLogout} style={{ color:"rgba(239,83,80,0.8)", cursor:"pointer" }}>
            {Icons.logout}{!collapsed && T.logout}
          </div>
        </div>
      </aside>

      <div className="dash-main">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setCollapsed(c => !c)} style={{ border:"none" }}>{Icons.menu}</button>
          <div className="topbar-title">{title}</div>
          <div className="topbar-actions">
            <button className="icon-btn" onClick={toggle}><span style={{ width:18,height:18 }}>{isDark ? Icons.sun : Icons.moon}</span></button>
            <button className="icon-btn" onClick={switchLang}><span style={{ width:16,height:16 }}>{Icons.globe}</span></button>
            {user?.role !== "admin" && (
              <button className="icon-btn" onClick={() => nav("/dashboard/notifications")}>
                <span style={{ width:18,height:18 }}>{Icons.notif}</span>
                {unread > 0 && <span className="dot" />}
              </button>
            )}
            <div className="avatar" onClick={() => nav("/dashboard/profile")} style={{ cursor:"pointer" }}>
              {user?.profilePicture?.secure_url ? <img src={user.profilePicture.secure_url} alt={user.userName} /> : initials}
            </div>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}
