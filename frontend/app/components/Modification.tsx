'use client';

import React, { useEffect, useState } from 'react';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

type MeResponse = {
  id: number;
  email: string;
  nickname: string;
};

interface ModificationProps {
  open: boolean;
  onClose: () => void;
  onUpdated?: (me: MeResponse | null) => void; // 헤더 닉네임 갱신용
}

export default function Modification({
  open,
  onClose,
  onUpdated,
}: ModificationProps) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 열릴 때마다 내 정보 로드
  useEffect(() => {
    if (!open) return;

    const fetchMe = async () => {
      setLoading(true);
      setMessage(null);
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, {
          credentials: 'include',
        });
        if (!res.ok) {
          setMe(null);
          return;
        }
        const data: MeResponse = await res.json();
        setMe(data);
        setNickname(data.nickname);
      } catch {
        setMe(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMe();
  }, [open]);

  if (!open) return null;

  const handleClose = () => {
    if (saving) return;
    onClose();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;

    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          nickname,
          password: password || undefined, // 비밀번호 비워두면 변경 안 함
        }),
      });
      if (!res.ok) {
        throw new Error('회원 정보 수정 중 오류가 발생했습니다.');
      }
      const updated: MeResponse = await res.json();
      setMe(updated);
      setPassword('');
      setMessage('회원 정보가 수정되었습니다.');
      onUpdated?.(updated);
    } catch (e: any) {
      setError(e.message || '회원 정보 수정에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const c1 = window.confirm('정말 탈퇴하시겠습니까?');
    if (!c1) return;
    const c2 = window.confirm(
      '탈퇴 후에는 복구가 불가능합니다. 정말로 탈퇴하시겠습니까?',
    );
    if (!c2) return;

    try {
      const res = await fetch(`${API_BASE}/api/auth/delete`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error('회원 탈퇴 중 오류가 발생했습니다.');
      }
      alert('회원 탈퇴가 완료되었습니다.');
      onUpdated?.(null);
      onClose();
      window.location.href = '/';
    } catch (e: any) {
      alert(e.message || '회원 탈퇴에 실패했습니다.');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* 배경 */}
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
          maxWidth: 480,
          backgroundColor: '#fff',
          borderRadius: 12,
          boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
          padding: 24,
          zIndex: 1101,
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
            마이페이지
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

        {loading ? (
          <div>불러오는 중...</div>
        ) : !me ? (
          <div>로그인 상태가 아닙니다.</div>
        ) : (
          <>
            <form
              onSubmit={handleSave}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                marginBottom: 20,
              }}
            >
              {/* 아이디(이메일) readonly */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 13,
                    marginBottom: 4,
                  }}
                >
                  아이디 (이메일)
                </label>
                <input
                  value={me.email}
                  readOnly
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #ddd',
                    fontSize: 14,
                    backgroundColor: '#f9f9f9',
                  }}
                />
              </div>

              {/* 닉네임 수정 */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 13,
                    marginBottom: 4,
                  }}
                >
                  닉네임
                </label>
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

              {/* 비밀번호 수정 */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 13,
                    marginBottom: 4,
                  }}
                >
                  새 비밀번호 (변경 시에만 입력)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="변경하지 않으려면 비워두세요"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #ccc',
                    fontSize: 14,
                  }}
                />
              </div>

              {message && (
                <div style={{ fontSize: 13, color: '#008000' }}>
                  {message}
                </div>
              )}
              {error && (
                <div style={{ fontSize: 13, color: '#c00' }}>{error}</div>
              )}

              <button
                type="submit"
                disabled={saving}
                style={{
                  marginTop: 4,
                  padding: '10px 0',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: '#111',
                  color: '#fff',
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: saving ? 'default' : 'pointer',
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving ? '저장 중...' : '회원 정보 저장'}
              </button>
            </form>

            {/* 회원 탈퇴 */}
            <section
              style={{
                paddingTop: 12,
                borderTop: '1px solid #eee',
              }}
            >
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  margin: '0 0 8px',
                }}
              >
                회원 탈퇴
              </h3>
              <p
                style={{
                  fontSize: 12,
                  color: '#666',
                  margin: '0 0 10px',
                }}
              >
                탈퇴 시 계정 및 즐겨찾기 정보가 모두 삭제되며, 복구할 수
                없습니다.
              </p>
              <button
                type="button"
                onClick={handleDeleteAccount}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #c00',
                  backgroundColor: '#fff',
                  color: '#c00',
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                회원 탈퇴
              </button>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
