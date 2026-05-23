import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout';
import { authAPI } from '../../services/api';

export default function ForgetPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!email) { setError('Please enter your email'); return; }
    setError('');
    setLoading(true);
    try {
      await authAPI.forgetPassword({ email });
      navigate('/verify-code', { state: { email, mode: 'reset' } });
    } catch (err) {
      setError(err.response?.data?.message || 'Email not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-panel fade-up">
        <button className="back-btn" onClick={() => navigate('/login')}>◀ Forget Password?</button>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 28, textAlign: 'center' }}>
          No worries, we'll send you reset instructions.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <div style={{
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 24
        }}>
          <p style={{ fontSize: 13, textAlign: 'center', color: 'var(--text-secondary)', marginBottom: 20 }}>
            Choose how you'd like to receive your verification code.
          </p>
          <div className="form-group" style={{ position: 'relative' }}>
            <label className="form-label">Email</label>
            <input
              className="form-input"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <span className="form-input-icon">@</span>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
            <button className="btn btn-outline" onClick={() => navigate('/login')} style={{ flex: 1 }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleContinue} disabled={loading} style={{ flex: 1 }}>
              {loading ? 'Sending...' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
