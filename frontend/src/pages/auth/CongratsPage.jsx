import React from "react";
import { useNavigate } from "react-router-dom";

const CheckIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{width:48,height:48,color:"var(--success)"}}><polyline points="20 6 9 17 4 12"/></svg>;

export default function CongratsPage() {
  const nav = useNavigate();
  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"var(--bg)",padding:24}}>
      <div style={{background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:"var(--radius-lg)",padding:"48px 40px",textAlign:"center",maxWidth:400,width:"100%"}}>
        <div style={{width:96,height:96,borderRadius:"50%",background:"var(--success-bg)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 24px"}}>
          <CheckIcon />
        </div>
        <h2 style={{fontSize:24,fontWeight:900,marginBottom:10}}>Email Verified!</h2>
        <p style={{color:"var(--text-3)",marginBottom:28,lineHeight:1.6}}>
          Your account has been verified successfully.<br />You can now sign in and start trading.
        </p>
        <button className="btn btn-primary btn-full" onClick={() => nav("/login")}>
          Continue to Sign In
        </button>
      </div>
    </div>
  );
}
