import React, { useState, useEffect } from "react";
import { adminAPI } from "../../services/api";

// ─── Icons ────────────────────────────────────────────────
const Ic = {
  star:    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" style={{width:13,height:13}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  block:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
  unlock:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>,
  trash:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  eye:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  close:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  phone:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 4.69 13a19.5 19.5 0 0 1-5.07-7.68A2 2 0 0 1 1.61 3.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.06 6.06l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  map:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  calendar:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  shield:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  clock:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
};

const BAN_DURATION_OPTIONS = [
  "1 day", "3 days", "7 days", "14 days", "30 days", "90 days", "Permanent"
];

function StarDisplay({ rating = 0, count = 0 }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      {[1,2,3,4,5].map(n => (
        <span key={n} style={{ color: n <= Math.round(rating) ? "#f59e0b" : "var(--border)" }}>{Ic.star}</span>
      ))}
      <span style={{ fontSize: 12, color: "var(--text-3)", marginLeft: 4 }}>
        {rating > 0 ? `${rating.toFixed(1)} (${count})` : "No ratings"}
      </span>
    </div>
  );
}

export default function UsersManagement() {
  const [users, setUsers]           = useState([]);
  const [search, setSearch]         = useState("");
  const [page, setPage]             = useState(1);
  const [role, setRole]             = useState("");
  const [status, setStatus]         = useState("");
  const [loading, setLoading]       = useState(true);
  const [profileModal, setProfileModal] = useState(null);
  const [blockModal, setBlockModal]     = useState(null);
  const [banReason, setBanReason]       = useState("");
  const [banDuration, setBanDuration]   = useState("Permanent");
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast]           = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getUsers({ page, limit: 20, search, role, status });
      const d = data.date || data.data || {};
      setUsers(d.users || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, search, role, status]);

  const openBlock = (u) => {
    setBlockModal(u);
    setBanReason("");
    setBanDuration("Permanent");
    setProfileModal(null);
  };

  const handleBlock = async () => {
    if (!blockModal) return;
    setActionLoading(true);
    const isActive = (blockModal.status || "").toLowerCase() === "active";
    const newStatus = isActive ? "suspended" : "active";
    try {
      await adminAPI.setUserStatus(blockModal._id, {
        status: newStatus,
        banReason: isActive ? banReason : "",
        banDuration: isActive ? banDuration : "",
      });
      setUsers(us => us.map(u =>
        u._id === blockModal._id
          ? { ...u, status: newStatus, banReason: isActive ? (banReason + (banDuration ? `. Duration: ${banDuration}` : "")) : "" }
          : u
      ));
      setBlockModal(null);
      showToast(isActive ? "User blocked successfully" : "User reactivated successfully");
    } catch (e) {
      showToast(e.response?.data?.message || "Failed to update user status", "error");
    }
    setActionLoading(false);
  };

  const handleDelete = async (userId) => {
    setProfileModal(null);
    if (!window.confirm("Delete this user permanently? Their transaction history will be preserved with a 'Deleted User' label.")) return;
    try {
      await adminAPI.deleteUser(userId);
      // Mark as deleted in UI — keep visible with deleted badge (soft-delete)
      setUsers(us => us.map(u => u._id === userId ? { ...u, status: "deleted", isDeleted: true } : u));
      showToast("User deleted. Transaction history preserved.");
    } catch (e) {
      showToast(e.response?.data?.message || "Failed to delete user", "error");
    }
  };

  const filtered = users.filter(u =>
    !search ||
    (u.userName || "").toLowerCase().includes(search.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: 0 }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 20, right: 20, zIndex: 9999,
          padding: "12px 20px", borderRadius: 10,
          background: toast.type === "error" ? "var(--danger)" : "var(--success)",
          color: "#fff", fontWeight: 600, boxShadow: "var(--shadow-lg)", fontSize: 14,
        }}>
          {toast.msg}
        </div>
      )}

      <div className="section-header">
        <div className="section-title">Users Management</div>
      </div>

      {/* Filters */}
      <div className="filter-bar" style={{ marginBottom: 20 }}>
        <input
          className="search-input-sm"
          style={{ flex: 1, maxWidth: 280 }}
          placeholder="Search by name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="filter-select" value={role} onChange={e => setRole(e.target.value)}>
          <option value="">All Roles</option>
          <option value="farmer">Farmer</option>
          <option value="trader">Trader</option>
        </select>
        <select className="filter-select" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button className="btn btn-sm btn-outline" onClick={load} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 14, height: 14 }}>{Ic.refresh}</span> Refresh
        </button>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div style={{ textAlign: "center", padding: 48 }}>
              <span className="spinner" style={{ width: 28, height: 28, margin: "0 auto" }} />
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const isActive = (u.status || "").toLowerCase() === "active";
                  return (
                    <tr key={u._id} style={{ cursor: "pointer" }} onClick={() => setProfileModal(u)}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, color: "var(--accent)", overflow: "hidden", flexShrink: 0 }}>
                            {u.profilePicture?.secure_url
                              ? <img src={u.profilePicture.secure_url} alt="" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
                              : (u.userName || "?").charAt(0).toUpperCase()
                            }
                          </div>
                          <span style={{ fontWeight: 600 }}>{u.userName}</span>
                          {(u.isDeleted || u.status === "deleted") && (
                            <span style={{fontSize:10,background:"#6b7280",color:"#fff",borderRadius:4,padding:"1px 5px",fontWeight:700,marginLeft:4}}>DELETED</span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: 13, color: "var(--text-2)" }}>{u.email}</td>
                      <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                      <td>
                        {u.role === "farmer"
                          ? <StarDisplay rating={u.averageRating || 0} count={u.ratingCount || 0} />
                          : <span style={{ color: "var(--text-4)", fontSize: 12 }}>N/A</span>
                        }
                      </td>
                      <td>
                        <span className={`badge ${isActive ? "badge-success" : "badge-danger"}`}>
                          {u.status || "active"}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: "var(--text-3)" }}>{u.createdAt?.slice(0, 10)}</td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="btn btn-sm btn-outline"
                            title="View Full Profile"
                            onClick={() => setProfileModal(u)}
                            style={{ display: "flex", alignItems: "center", gap: 4 }}
                          >
                            <span style={{ width: 14, height: 14 }}>{Ic.eye}</span>
                          </button>
                          <button
                            className={`btn btn-sm ${isActive ? "btn-danger" : "btn-primary"}`}
                            title={isActive ? "Block User" : "Unblock User"}
                            onClick={() => openBlock(u)}
                            style={{ display: "flex", alignItems: "center", gap: 4 }}
                          >
                            <span style={{ width: 14, height: 14 }}>{isActive ? Ic.block : Ic.unlock}</span>
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            title="Delete User"
                            onClick={() => handleDelete(u._id)}
                            style={{ display: "flex", alignItems: "center", gap: 4 }}
                          >
                            <span style={{ width: 14, height: 14 }}>{Ic.trash}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: "center", padding: 40, color: "var(--text-3)" }}>No users found</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Profile Detail Modal ──────────────────────────────── */}
      {profileModal && !blockModal && (
        <div className="modal-overlay" onClick={() => setProfileModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className="modal-header">
              <div className="modal-title">User Profile</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setProfileModal(null)} style={{ display: "flex", alignItems: "center" }}>
                <span style={{ width: 16, height: 16 }}>{Ic.close}</span>
              </button>
            </div>

            {/* Profile Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 0", borderBottom: "1px solid var(--border)", marginBottom: 20 }}>
              <div style={{ width: 76, height: 76, borderRadius: "50%", background: "var(--bg-input)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 30, border: "3px solid var(--accent)", flexShrink: 0, overflow: "hidden" }}>
                {profileModal.profilePicture?.secure_url
                  ? <img src={profileModal.profilePicture.secure_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : (profileModal.userName || "?").charAt(0).toUpperCase()
                }
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 4 }}>{profileModal.userName}</div>
                <div style={{ color: "var(--text-3)", fontSize: 14, marginBottom: 8 }}>{profileModal.email}</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span className={`badge badge-${profileModal.role}`}>{profileModal.role}</span>
                  <span className={`badge ${(profileModal.status || "").toLowerCase() === "active" ? "badge-success" : "badge-danger"}`}>
                    {profileModal.status || "active"}
                  </span>
                  {profileModal.isVerified && <span className="badge badge-info">Verified</span>}
                </div>
              </div>
            </div>

            {/* Info Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              {[
                { icon: Ic.phone,    label: "Phone",        val: profileModal.phone || "—" },
                { icon: Ic.calendar, label: "Joined",       val: profileModal.createdAt?.slice(0, 10) || "—" },
                { icon: Ic.map,      label: "City",         val: profileModal.address?.city || "—" },
                { icon: Ic.map,      label: "Governorate",  val: profileModal.address?.governorate || "—" },
                { icon: Ic.shield,   label: "Verified",     val: profileModal.isVerified ? "Yes" : "No" },
                { icon: Ic.clock,    label: "Last Seen",    val: profileModal.lastSeen ? new Date(profileModal.lastSeen).toLocaleDateString() : "—" },
              ].map((item, i) => (
                <div key={i} style={{ background: "var(--bg-input)", borderRadius: 10, padding: "10px 14px", border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--text-3)", marginBottom: 4 }}>
                    {item.icon} {item.label}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{item.val}</div>
                </div>
              ))}
            </div>

            {/* Farmer rating */}
            {profileModal.role === "farmer" && (
              <div style={{ background: "var(--bg-input)", borderRadius: 10, padding: "12px 14px", border: "1px solid var(--border)", marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 8 }}>Farmer Rating</div>
                <StarDisplay rating={profileModal.averageRating || 0} count={profileModal.ratingCount || 0} />
              </div>
            )}

            {/* Ban reason if suspended */}
            {(profileModal.status || "").toLowerCase() === "suspended" && profileModal.banReason && (
              <div style={{ background: "var(--danger-bg)", borderRadius: 10, padding: "12px 14px", border: "1px solid var(--danger)", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--danger)", marginBottom: 6, fontWeight: 700 }}>
                  <span style={{ width: 14, height: 14 }}>{Ic.block}</span> Ban Reason
                </div>
                <div style={{ fontSize: 14, color: "var(--text-1)" }}>{profileModal.banReason}</div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button
                className={`btn ${(profileModal.status || "").toLowerCase() === "active" ? "btn-danger" : "btn-primary"}`}
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                onClick={() => openBlock(profileModal)}
              >
                <span style={{ width: 16, height: 16 }}>
                  {(profileModal.status || "").toLowerCase() === "active" ? Ic.block : Ic.unlock}
                </span>
                {(profileModal.status || "").toLowerCase() === "active" ? "Block User" : "Unblock User"}
              </button>
              <button
                className="btn btn-danger btn-outline"
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                onClick={() => handleDelete(profileModal._id)}
              >
                <span style={{ width: 16, height: 16 }}>{Ic.trash}</span> Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Block / Unblock Modal ─────────────────────────────── */}
      {blockModal && (
        <div className="modal-overlay" onClick={() => setBlockModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 18, height: 18, color: (blockModal.status || "").toLowerCase() === "active" ? "var(--danger)" : "var(--success)" }}>
                  {(blockModal.status || "").toLowerCase() === "active" ? Ic.block : Ic.unlock}
                </span>
                {(blockModal.status || "").toLowerCase() === "active" ? "Block User" : "Unblock User"}
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setBlockModal(null)} style={{ display: "flex", alignItems: "center" }}>
                <span style={{ width: 16, height: 16 }}>{Ic.close}</span>
              </button>
            </div>

            {/* User card inside block modal */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, background: "var(--bg-input)", borderRadius: 12, padding: "14px 16px", marginBottom: 20, border: "1px solid var(--border)" }}>
              <div style={{ width: 54, height: 54, borderRadius: "50%", background: "var(--bg-card)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 22, flexShrink: 0, overflow: "hidden" }}>
                {blockModal.profilePicture?.secure_url
                  ? <img src={blockModal.profilePicture.secure_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : (blockModal.userName || "?").charAt(0).toUpperCase()
                }
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{blockModal.userName}</div>
                <div style={{ fontSize: 13, color: "var(--text-3)" }}>{blockModal.email}</div>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <span className={`badge badge-${blockModal.role}`}>{blockModal.role}</span>
                  <span style={{ fontSize: 11, color: "var(--text-4)" }}>Joined {blockModal.createdAt?.slice(0, 10)}</span>
                </div>
              </div>
            </div>

            {(blockModal.status || "").toLowerCase() === "active" ? (
              <>
                {/* Warning message shown to admin */}
                <div style={{ background: "var(--warning-bg)", borderRadius: 10, padding: "12px 16px", border: "1px solid var(--warning)", marginBottom: 20 }}>
                  <p style={{ color: "var(--warning)", fontSize: 13, fontWeight: 600, margin: 0 }}>
                    This user will receive the following message when they attempt to sign in:
                  </p>
                  <p style={{ color: "var(--text-2)", fontSize: 13, marginTop: 8, fontStyle: "italic", margin: "8px 0 0" }}>
                    "Your account has been suspended by the admin.
                    {banReason ? ` Reason: ${banReason}` : ""}
                    {banDuration ? ` Duration: ${banDuration}` : ""}
                    "
                  </p>
                </div>

                {/* Reason */}
                <div className="field" style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: "var(--text-2)", display: "block", marginBottom: 6 }}>
                    Reason for Ban <span style={{ color: "var(--text-4)", fontWeight: 400 }}>(shown to user on login)</span>
                  </label>
                  <textarea
                    value={banReason}
                    onChange={e => setBanReason(e.target.value)}
                    placeholder="e.g. Violation of platform terms, spam, fraudulent activity…"
                    rows={3}
                    style={{ width: "100%", background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", color: "var(--text-1)", resize: "vertical", fontSize: 14 }}
                  />
                </div>

                {/* Duration */}
                <div className="field" style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: "var(--text-2)", display: "block", marginBottom: 6 }}>
                    Ban Duration
                  </label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {BAN_DURATION_OPTIONS.map(d => (
                      <button
                        key={d}
                        onClick={() => setBanDuration(d)}
                        style={{
                          padding: "6px 14px", borderRadius: 20,
                          border: `2px solid ${banDuration === d ? "var(--danger)" : "var(--border)"}`,
                          background: banDuration === d ? "var(--danger-bg)" : "transparent",
                          color: banDuration === d ? "var(--danger)" : "var(--text-2)",
                          fontWeight: banDuration === d ? 700 : 500,
                          cursor: "pointer", fontSize: 13,
                        }}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setBlockModal(null)}>Cancel</button>
                  <button
                    className="btn btn-danger"
                    style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                    disabled={actionLoading}
                    onClick={handleBlock}
                  >
                    <span style={{ width: 15, height: 15 }}>{Ic.block}</span>
                    {actionLoading ? "Blocking…" : "Confirm Block"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p style={{ color: "var(--text-2)", fontSize: 14, marginBottom: 20, lineHeight: 1.6 }}>
                  Are you sure you want to <strong>reactivate</strong> this user's account? They will regain full access to the platform.
                </p>
                {blockModal.banReason && (
                  <div style={{ background: "var(--bg-input)", borderRadius: 10, padding: "10px 14px", border: "1px solid var(--border)", marginBottom: 20 }}>
                    <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 4 }}>Previous ban reason</div>
                    <div style={{ fontSize: 13, color: "var(--text-2)" }}>{blockModal.banReason}</div>
                  </div>
                )}
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setBlockModal(null)}>Cancel</button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                    disabled={actionLoading}
                    onClick={handleBlock}
                  >
                    <span style={{ width: 15, height: 15 }}>{Ic.unlock}</span>
                    {actionLoading ? "Processing…" : "Reactivate User"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
