'use client';

import React, { useState } from 'react';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

type Mode = 'login' | 'signup';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess?: () => void; // 로그인/회원가입 성공 후 호출 (상위에서 isLoggedIn 갱신)
}

export default function AuthModal({ open, onClose, onAuthSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setNickname('');
    setError(null);
  };

  const handleClose = () => {
    if (loading) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include', // JWT 쿠키 등 받을 때
          body: JSON.stringify({ email, password }),
        });
        if (!res.ok) {
          const msg = res.status === 401 ? '이메일 또는 비밀번호가 올바르지 않습니다.' : '로그인 중 오류가 발생했습니다.';
          throw new Error(msg);
        }
      } else {
        const res = await fetch(`${API_BASE}/api/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, nickname }),
        });
        if (!res.ok) {
          const msg = res.status === 409 ? '이미 존재하는 이메일입니다.' : '회원가입 중 오류가 발생했습니다.';
          throw new Error(msg);
        }
      }

      setLoading(false);
      resetForm();
      onAuthSuccess?.();
      onClose();
    } catch (e: any) {
      setLoading(false);
      setError(e.message || '요청 중 오류가 발생했습니다.');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
      }}
    >
      {/* 배경 오버레이 */}
      <div
        onClick={handleClose}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.45)',
        }}
      />
      {/* 팝업 카드 */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 420,
          backgroundColor: '#fff',
          borderRadius: 12,
          boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
          padding: 24,
          zIndex: 1001,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
            {mode === 'login' ? '로그인' : '회원가입'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            style={{
              border: 'none',
              background: 'none',
              fontSize: 20,
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* 탭 */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 16,
          }}
        >
          <button
            type="button"
            onClick={() => setMode('login')}
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 999,
              border: mode === 'login' ? '2px solid #111' : '1px solid #ccc',
              backgroundColor: mode === 'login' ? '#111' : '#fff',
              color: mode === 'login' ? '#fff' : '#111',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 999,
              border: mode === 'signup' ? '2px solid #111' : '1px solid #ccc',
              backgroundColor: mode === 'signup' ? '#111' : '#fff',
              color: mode === 'signup' ? '#fff' : '#111',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            회원가입
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mode === 'signup' && (
            <div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>닉네임</label>
              <input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid #ccc',
                  fontSize: 14,
                }}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>이메일</label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid #ccc',
                fontSize: 14,
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid #ccc',
                fontSize: 14,
              }}
            />
          </div>

          {error && (
            <div style={{ fontSize: 13, color: '#c00', marginTop: 4 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 8,
              padding: '10px 0',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#111',
              color: '#fff',
              fontSize: 15,
              fontWeight: 600,
              cursor: loading ? 'default' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading
              ? '처리 중...'
              : mode === 'login'
              ? '로그인'
              : '회원가입 완료'}
          </button>
        </form>
      </div>
    </div>
  );
}
