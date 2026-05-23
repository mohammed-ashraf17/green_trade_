import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function ChooseRolePage() {
  const navigate = useNavigate();

  return (
    <div style={{ background: 'var(--bg-dark)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Choose Your Role</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: 40 }}>Tell us who you are so we can give you the best experience</p>
      <div className="role-cards" style={{ maxWidth: 600, width: '100%' }}>
        {[
          { emoji: '<svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>', label: "I'm A Farmer", role: 'farmer' },
          { emoji: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:40,height:40}}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>, label: "I'm A Trader", role: 'trader' }
        ].map(r => (
          <div key={r.role} className="role-card" onClick={() => navigate(`/register?role=${r.role}`)}>
            <div className="role-card-img">{r.emoji}</div>
            <div className="role-card-body">
              <h3>{r.label}</h3>
              <button className="btn btn-primary" style={{ width: '100%' }}>
                Register as {r.role.charAt(0).toUpperCase() + r.role.slice(1)}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
