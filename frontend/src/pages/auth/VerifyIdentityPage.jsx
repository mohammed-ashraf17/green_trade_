import React from "react";
import { useNavigate } from "react-router-dom";
import AuthShell from "../../components/AuthShell";

export default function VerifyIdentityPage() {
  const nav = useNavigate();
  return (
    <AuthShell>
      <div style={{ textAlign: "center" }}>
        <div className="back-btn" style={{ justifyContent: "center" }} onClick={() => nav(-1)}>◀ Back</div>
        <div className="auth-title">Verify Your Identity</div>
        <div style={{ width: 130, height: 130, borderRadius: "50%", background: "radial-gradient(circle, var(--green-700), var(--green-900))", display: "flex", alignItems: "center", justifyContent: "center", margin: "24px auto", fontSize: 60, border: "2px solid var(--border-mid)" }}><svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" style={{width:60,height:60}}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
        <p style={{ color: "var(--text-3)", fontSize: 14, lineHeight: 1.7, marginBottom: 28, maxWidth: 320, margin: "0 auto 28px" }}>
          We need to verify your identity before you can use the service. Your information will be encrypted and stored securely.
        </p>
        <button className="btn btn-primary" style={{ minWidth: 220 }} onClick={() => nav("/congratulations")}>
          Verify Identity
        </button>
      </div>
    </AuthShell>
  );
}
