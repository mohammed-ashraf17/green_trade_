import React, { useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthShell from "../../components/AuthShell";
import { authAPI } from "../../services/api";

const WarnIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;

export default function VerifyCodePage() {
  const loc = useLocation();
  const nav = useNavigate();
  const email = loc.state?.email || "";
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const refs = useRef([]);

  const handleInput = (i, val) => {
    const d = val.replace(/\D/g, "");
    if (!d) return;
    const newOtp = [...otp];
    newOtp[i] = d[0];
    setOtp(newOtp);
    refs.current[i + 1]?.focus();
  };
  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      const newOtp = [...otp];
      if (!newOtp[i] && i > 0) refs.current[i - 1]?.focus();
      newOtp[i] = "";
      setOtp(newOtp);
    }
  };

  const submit = async () => {
    const code = otp.join("");
    if (code.length < 6) { setError("Please enter all 6 digits"); return; }
    setError("");
    nav("/reset-password", { state: { email, otp: code } });
  };

  return (
    <AuthShell>
      <div className="auth-title">Enter Reset Code</div>
      <div className="auth-subtitle">
        Check your Gmail for the 6-digit code sent to <strong style={{color:"var(--accent)"}}>{email}</strong>
      </div>
      {error && <div className="alert alert-error"><WarnIcon /> {error}</div>}
      <div className="otp-inputs">
        {otp.map((digit, i) => (
          <input
            key={i} ref={el => refs.current[i] = el}
            className="otp-input" maxLength={6} value={digit}
            onChange={e => handleInput(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            autoFocus={i === 0}
          />
        ))}
      </div>
      <button className="btn btn-primary btn-full" onClick={submit} disabled={otp.join("").length < 6}>
        Continue
      </button>
      <p style={{textAlign:"center",marginTop:14,fontSize:12,color:"var(--text-4)"}}>OTP is sent only to Gmail — check spam folder too</p>
    </AuthShell>
  );
}
