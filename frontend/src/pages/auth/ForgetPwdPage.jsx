import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../../components/AuthShell";
import { authAPI } from "../../services/api";

const MailIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
const WarnIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;

export default function ForgetPwdPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await authAPI.forgetPwd({ email });
      nav("/verify-code", { state: { email } });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <div className="auth-title">Forgot Password</div>
      <div className="auth-subtitle">Enter your email and we'll send a reset code to your Gmail</div>
      {error && <div className="alert alert-error"><WarnIcon /> {error}</div>}
      <form onSubmit={submit}>
        <div className="field">
          <label>Email Address</label>
          <div className="field-wrap">
            <input type="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
            <span className="field-icon"><MailIcon /></span>
          </div>
        </div>
        <button className="btn btn-primary btn-full" disabled={loading} style={{ marginTop: 8 }}>
          {loading ? <><span className="spinner" style={{width:16,height:16}} /> Sending…</> : "Send Reset Code"}
        </button>
      </form>
      <p className="auth-footer"><Link to="/login" className="auth-link">Back to Sign In</Link></p>
    </AuthShell>
  );
}
