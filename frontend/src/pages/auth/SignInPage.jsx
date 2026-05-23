import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../../components/AuthShell";
import { authAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const EyeIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const EyeOffIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
const MailIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
const WarnIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;

export default function SignInPage() {
  const nav = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
    setError(""); setLoading(true);
    try {
      const { data } = await authAPI.signIn(form);
      const d = data.date;
      const prefix = d.user?.role === "admin" ? "Admin" : "User";
      login(d.user, d.access_token, d.refresh_token, prefix);
      nav("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid email or password";
      // Highlight suspended/blocked accounts clearly
      const isBlocked = err.response?.status === 403 || msg.toLowerCase().includes("suspend");
      setError({ text: msg, blocked: isBlocked });
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <div className="auth-title">Sign In</div>
      <div className="auth-subtitle">Welcome back — let's grow together</div>
      {error && (error.blocked ? (
        <div style={{background:"rgba(239,83,80,0.12)",border:"2px solid #ef5350",borderRadius:10,padding:"14px 16px",marginBottom:16,textAlign:"center"}}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#ef5350" strokeWidth="2" style={{width:36,height:36,margin:"0 auto 8px",display:"block"}}><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
          <div style={{fontWeight:700,fontSize:15,color:"#ef5350",marginBottom:6}}>Account Suspended</div>
          <div style={{fontSize:13,color:"var(--text-2)",lineHeight:1.5}}>{error.text}</div>
        </div>
      ) : (<div className="alert alert-error"><WarnIcon /> {error.text || error}</div>))}
      <form onSubmit={submit}>
        <div className="field">
          <label>Email</label>
          <div className="field-wrap">
            <input type="email" placeholder="your@email.com" value={form.email} onChange={set("email")} required />
            <span className="field-icon"><MailIcon /></span>
          </div>
        </div>
        <div className="field">
          <label>Password</label>
          <div className="field-wrap">
            <input type={showPw ? "text" : "password"} placeholder="••••••••" value={form.password} onChange={set("password")} required />
            <span className="field-icon" onClick={() => setShowPw(!showPw)}>
              {showPw ? <EyeOffIcon /> : <EyeIcon />}
            </span>
          </div>
        </div>
        <div style={{ textAlign: "right", marginBottom: 18 }}>
          <Link to="/forget-password" className="auth-link" style={{ fontSize: 13 }}>Forgot password?</Link>
        </div>
        <button className="btn btn-primary btn-full" disabled={loading}>
          {loading ? <><span className="spinner" style={{width:16,height:16}} /> Signing in…</> : "Sign In"}
        </button>
      </form>
      <p className="auth-footer">Don't have an account? <Link to="/register" className="auth-link">Register</Link></p>
    </AuthShell>
  );
}
