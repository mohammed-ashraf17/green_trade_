import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthShell from "../../components/AuthShell";
import { authAPI } from "../../services/api";

const MailIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:48,height:48,color:"var(--accent)"}}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
const CheckIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>;
const WarnIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;

export default function ConfirmEmailPage() {
  const loc = useLocation();
  const nav = useNavigate();
  const email = loc.state?.email || "";
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [timer, setTimer] = useState(60);
  const refs = useRef([]);

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer(s => s - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [timer]);

  const handleInput = (i, val) => {
    const digits = val.replace(/\D/g, "");
    if (!digits) return;
    const newOtp = [...otp];
    newOtp[i] = digits[0];
    setOtp(newOtp);
    if (digits.length > 1) {
      // paste handling
      const filled = [...otp];
      digits.split("").forEach((d, j) => { if (i + j < 6) filled[i + j] = d; });
      setOtp(filled);
      refs.current[Math.min(i + digits.length, 5)]?.focus();
    } else {
      refs.current[i + 1]?.focus();
    }
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      const newOtp = [...otp];
      if (!newOtp[i] && i > 0) { refs.current[i - 1]?.focus(); }
      newOtp[i] = "";
      setOtp(newOtp);
    }
  };

  const submit = async () => {
    const code = otp.join("");
    if (code.length < 6) { setError("Please enter the 6-digit code"); return; }
    setError(""); setLoading(true);
    try {
      await authAPI.confirmEmail({ email, otp: code });
      nav("/congratulations", { state: { email } });
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired OTP");
      setOtp(["", "", "", "", "", ""]);
      refs.current[0]?.focus();
    } finally { setLoading(false); }
  };

  const resend = async () => {
    setResending(true); setError(""); setSuccess("");
    try {
      await authAPI.resendOtp({ email });
      setSuccess("New OTP sent to your Gmail!");
      setTimer(60);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend");
    } finally { setResending(false); }
  };

  return (
    <AuthShell>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 80, height: 80, borderRadius: "50%", background: "var(--accent-glow)", marginBottom: 16 }}>
          <MailIcon />
        </div>
        <div className="auth-title">Check Your Gmail</div>
        <div className="auth-subtitle">
          We sent a 6-digit verification code to<br />
          <strong style={{ color: "var(--accent)" }}>{email}</strong>
        </div>
      </div>

      {error   && <div className="alert alert-error"><WarnIcon /> {error}</div>}
      {success && <div className="alert alert-success"><CheckIcon /> {success}</div>}

      <div className="otp-inputs">
        {otp.map((digit, i) => (
          <input
            key={i}
            ref={el => refs.current[i] = el}
            className="otp-input"
            maxLength={6}
            value={digit}
            onChange={e => handleInput(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            autoFocus={i === 0}
          />
        ))}
      </div>

      <button className="btn btn-primary btn-full" onClick={submit} disabled={loading || otp.join("").length < 6}>
        {loading ? <><span className="spinner" style={{width:16,height:16}} /> Verifying…</> : "Verify Email"}
      </button>

      <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "var(--text-3)" }}>
        Didn't receive it?{" "}
        {timer > 0
          ? <span>Resend in {timer}s</span>
          : <span className="auth-link" onClick={resend} style={{ cursor: "pointer" }}>
              {resending ? "Sending…" : "Resend OTP"}
            </span>
        }
      </p>
      <p style={{ textAlign: "center", marginTop: 8, fontSize: 12, color: "var(--text-4)" }}>
        OTP is sent to your Gmail only — check spam if not found
      </p>
    </AuthShell>
  );
}
