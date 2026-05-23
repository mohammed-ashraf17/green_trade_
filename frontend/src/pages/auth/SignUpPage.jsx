import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthShell from "../../components/AuthShell";
import { authAPI } from "../../services/api";

const Icon = {
  eye:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
  user:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  mail:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  phone:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 10.5a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 0h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 7.91a16 16 0 0 0 8 8l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 24 16.92z"/></svg>,
  map:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  farmer: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 0 0-6.88 17.25"/><path d="M12 2c2.76 0 5.26 1.12 7.07 2.93"/><path d="M12 7v10"/><path d="M8 11h8"/></svg>,
  trader: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h18"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M3 21h18"/></svg>,
  camera: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>,
  warn:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
};

export default function SignUpPage() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const presetRole = searchParams.get("role");
  const [role, setRole] = useState(presetRole === "farmer" ? "farmer" : "trader");
  const roleIsLocked = !!presetRole; // If role came from URL (landing page button), lock it
  const [avatar, setAvatar] = useState(null);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", password: "", cPassword: "",
    phone: "", street: "", city: "", governorate: "", landMark: "",
  });

  // Override browser back button to always go to /
  React.useEffect(() => {
    window.history.pushState(null, "", window.location.href);
    const handlePopState = () => nav("/", { replace: true });
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [nav]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.cPassword) { setError("Passwords do not match"); return; }
    setError(""); setLoading(true);
    try {
      const fd = new FormData();
      if (avatar) fd.append("avatar", avatar);
      fd.append("userName", `${form.firstName} ${form.lastName}`.trim());
      fd.append("email", form.email);
      fd.append("password", form.password);
      fd.append("cPassword", form.cPassword);
      fd.append("phone", form.phone);
      fd.append("role", role);
      fd.append("street", form.street);
      fd.append("city", form.city);
      fd.append("governorate", form.governorate);
      fd.append("landMark", form.landMark);
      await authAPI.signUp(fd);
      nav("/confirm-email", { state: { email: form.email } });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <div className="auth-title">Create Account</div>
      <div className="auth-subtitle">Join Green Trade today</div>
      {error && <div className="alert alert-error">{Icon.warn} {error}</div>}

      {/* Avatar upload */}
      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <label style={{ cursor: "pointer" }}>
          <div style={{
            width: 68, height: 68, borderRadius: "50%", margin: "0 auto 8px",
            background: "var(--bg-input)", border: "2px dashed var(--border-mid)",
            display: "flex", alignItems: "center", justifyContent: "center",
            overflow: "hidden",
          }}>
            {avatar
              ? <img src={URL.createObjectURL(avatar)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <span style={{ color: "var(--text-3)" }}>{Icon.camera}</span>
            }
          </div>
          <span style={{ fontSize: 12, color: "var(--text-3)" }}>Upload photo</span>
          <input type="file" accept="image/*" hidden onChange={(e) => setAvatar(e.target.files[0])} />
        </label>
      </div>

      {/* Role */}
      <div className="role-tabs">
        <div
          className={`role-tab ${role === "trader" ? "active" : ""} ${roleIsLocked && role === "farmer" ? "disabled" : ""}`}
          onClick={() => !roleIsLocked && setRole("trader")}
          style={roleIsLocked ? { opacity: role === "trader" ? 1 : 0.35, cursor: "default" } : { cursor: "pointer" }}
          title={roleIsLocked ? "Role was set from registration page" : undefined}
        >
          {Icon.trader} Trader
        </div>
        <div
          className={`role-tab ${role === "farmer" ? "active" : ""} ${roleIsLocked && role === "trader" ? "disabled" : ""}`}
          onClick={() => !roleIsLocked && setRole("farmer")}
          style={roleIsLocked ? { opacity: role === "farmer" ? 1 : 0.35, cursor: "default" } : { cursor: "pointer" }}
          title={roleIsLocked ? "Role was set from registration page" : undefined}
        >
          {Icon.farmer} Farmer
        </div>
        {roleIsLocked && (
          <p style={{ width: "100%", textAlign: "center", fontSize: 12, color: "var(--text-3)", marginTop: 6 }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14,display:"inline",verticalAlign:"middle",marginRight:4}}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>Role is set to <strong>{role}</strong> — cannot be changed after registration.
          </p>
        )}
      </div>

      <form onSubmit={submit}>
        <div className="field-row">
          <div className="field"><label>First Name</label><input placeholder="Ahmed" value={form.firstName} onChange={set("firstName")} required /></div>
          <div className="field"><label>Last Name</label><input placeholder="Hassan" value={form.lastName} onChange={set("lastName")} required /></div>
        </div>
        <div className="field">
          <label>Email</label>
          <div className="field-wrap">
            <input type="email" placeholder="your@email.com" value={form.email} onChange={set("email")} required />
            <span className="field-icon">{Icon.mail}</span>
          </div>
        </div>
        <div className="field">
          <label>Password</label>
          <div className="field-wrap">
            <input type={showPw ? "text" : "password"} placeholder="••••••••" value={form.password} onChange={set("password")} required minLength={6} />
            <span className="field-icon" onClick={() => setShowPw(!showPw)}>{showPw ? Icon.eyeOff : Icon.eye}</span>
          </div>
        </div>
        <div className="field">
          <label>Confirm Password</label>
          <div className="field-wrap">
            <input type="password" placeholder="••••••••" value={form.cPassword} onChange={set("cPassword")} required />
          </div>
        </div>
        <div className="field">
          <label>Phone</label>
          <div className="field-wrap">
            <input placeholder="+20 1XX XXX XXXX" value={form.phone} onChange={set("phone")} />
            <span className="field-icon">{Icon.phone}</span>
          </div>
        </div>
        <div className="field-row">
          <div className="field"><label>Street</label><input placeholder="Street name" value={form.street} onChange={set("street")} /></div>
          <div className="field"><label>City</label><input placeholder="Cairo" value={form.city} onChange={set("city")} /></div>
        </div>
        <div className="field-row">
          <div className="field"><label>Governorate</label><input placeholder="Cairo" value={form.governorate} onChange={set("governorate")} /></div>
          <div className="field"><label>Landmark</label><input placeholder="Near..." value={form.landMark} onChange={set("landMark")} /></div>
        </div>
        <button className="btn btn-primary btn-full" disabled={loading} style={{ marginTop: 8 }}>
          {loading ? <><span className="spinner" style={{width:16,height:16}} /> Creating…</> : "Create Account"}
        </button>
      </form>
      <p className="auth-footer">Already have an account? <Link to="/login" className="auth-link">Sign in</Link></p>
    </AuthShell>
  );
}
