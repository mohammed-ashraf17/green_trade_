import React from 'react';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <div className="auth-left">
        <div className="auth-left-content">
          <span style={{ display: 'block', marginBottom: 20 }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:48,height:48,color:"#fff"}}><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg></span>
          <h1>Welcome To<br />Green Trade</h1>
          <p>Trade with confidence and Trade smarter. Let's grow your business together</p>
        </div>
      </div>
      <div className="auth-right">
        {children}
      </div>
    </div>
  );
}
