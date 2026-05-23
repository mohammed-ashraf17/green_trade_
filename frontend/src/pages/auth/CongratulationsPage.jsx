import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout';

export default function CongratulationsPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => navigate('/login'), 3000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <AuthLayout>
      <div className="auth-panel fade-up" style={{ textAlign: 'center' }}>
        <div className="congrats-icon"><svg style={{width:16,height:16,display:"inline-block",verticalAlign:"middle"}} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg></div>
        <h2 style={{ marginBottom: 12 }}>Congratulations</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          Your account is ready to use. You will be redirected to the Home page in a few seconds
        </p>
        <div className="spinner" style={{ marginTop: 24 }} />
      </div>
    </AuthLayout>
  );
}
