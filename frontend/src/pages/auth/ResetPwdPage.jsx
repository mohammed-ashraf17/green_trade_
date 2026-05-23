import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthShell from "../../components/AuthShell";
import { authAPI } from "../../services/api";

const EyeIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const EyeOffIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
const WarnIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;

export default function ResetPwdPage() {
  const loc = useLocation();
  const nav = useNavigate();
  const { email, otp } = loc.state || {};
  const [form, setForm] = useState({ newPassword: "", cPassword: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.cPassword) { setError("Passwords do not match"); return; }
    setError(""); setLoading(true);
    try {
      await authAPI.resetPwd({ email, otp, newPassword: form.newPassword, cPassword: form.cPassword });
      nav("/login", { state: { msg: "Password reset! Please sign in." } });
    } catch (err) {
      setError(err.response?.data?.message || "Reset failed");
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <div className="auth-title">Set New Password</div>
      <div className="auth-subtitle">Enter your new password below</div>
      {error && <div className="alert alert-error"><WarnIcon /> {error}</div>}
      <form onSubmit={submit}>
        <div className="field">
          <label>New Password</label>
          <div className="field-wrap">
            <input type={showPw ? "text" : "password"} placeholder="••••••••" value={form.newPassword} onChange={set("newPassword")} required minLength={6} />
            <span className="field-icon" onClick={() => setShowPw(!showPw)}>{showPw ? <EyeOffIcon /> : <EyeIcon />}</span>
          </div>
        </div>
        <div className="field">
          <label>Confirm Password</label>
          <div className="field-wrap">
            <input type="password" placeholder="••••••••" value={form.cPassword} onChange={set("cPassword")} required />
          </div>
        </div>
        <button className="btn btn-primary btn-full" disabled={loading} style={{marginTop:8}}>
          {loading ? <><span className="spinner" style={{width:16,height:16}} /> Resetting…</> : "Reset Password"}
        </button>
      </form>
    </AuthShell>
  );
}
