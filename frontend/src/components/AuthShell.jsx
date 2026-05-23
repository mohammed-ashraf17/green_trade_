import React from "react";

export default function AuthShell({ children }) {
  return (
    <div className="auth-shell">
      {/* Left panel */}
      <div className="auth-left">
        <div className="auth-left-bg" />
        <div className="auth-left-content">
          <div className="auth-left-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}>
              <path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z"/>
              <path d="M12 6v6l4 2"/>
            </svg>
            Agricultural Platform
          </div>
          <h1>Welcome To<br /><span>Green Trade</span></h1>
          <p>Trade with confidence and smarter. Let's grow your business together — connecting farmers and traders on one trusted platform.</p>
        </div>
      </div>
      {/* Right panel */}
      <div className="auth-right">
        <div className="auth-box fade-up">
          <div className="auth-logo">
            <div className="auth-logo-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                <path d="M8 12s1-4 4-4 4 4 4 4"/>
                <path d="M12 16v-4"/>
              </svg>
            </div>
            Green Trade
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
