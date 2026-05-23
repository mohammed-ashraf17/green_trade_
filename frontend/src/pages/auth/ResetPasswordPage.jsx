import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout';
import { authAPI } from '../../services/api';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { email, otp } = location.state || {};
  const [form, setForm] = useState({ newPassword: '', cPassword: '' });
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (form.newPassword !== form.cPassword) { setError('Passwords do not match'); return; }
    if (form.newPassword.length < 6) { setError('Password must be at least 6 characters'); return; }
    setError('');
    setLoading(true);
    try {
      await authAPI.resetPassword({ email, otp, newPassword: form.newPassword, cPassword: form.cPassword });
      navigate('/congratulations');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-panel fade-up">
        <button className="back-btn" onClick={() => navigate(-1)}>◀ Creating New Password</button>

        {error && <div className="alert alert-error">{error}</div>}

        <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 12, padding: 24, marginTop: 20 }}>
          <div className="form-group" style={{ position: 'relative' }}>
            <input
              className="form-input"
              type={showPass ? 'text' : 'password'}
              placeholder="Password"
              value={form.newPassword}
              onChange={set('newPassword')}
              required
            />
            <span className="form-input-icon" onClick={() => setShowPass(!showPass)} style={{ cursor: 'pointer' }}>@</span>
          </div>

          <div className="form-group" style={{ position: 'relative' }}>
            <input
              className="form-input"
              type="password"
              placeholder="Confirm Password"
              value={form.cPassword}
              onChange={set('cPassword')}
              required
            />
            <span className="form-input-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg></span>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', margin: '16px 0', cursor: 'pointer' }}>
            <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
            Remember me
          </label>

          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Saving...' : 'Continue'}
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}
