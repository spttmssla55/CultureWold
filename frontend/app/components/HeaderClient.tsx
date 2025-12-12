'use client';

import React, { useEffect, useState } from 'react';
import AuthModal from './AuthModal';
import Modification from './Modification';
import { useFavorites } from '../contexts/FavoritesContext'; // ✅ 추가

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

type MeResponse = {
  id: number;
  nickname: string;
  email: string;
};

export default function HeaderClient() {
  const [authOpen, setAuthOpen] = useState(false);
  const [mypageOpen, setMypageOpen] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loadingMe, setLoadingMe] = useState(true);

  const { refreshFavorites } = useFavorites(); // ✅ 전역 즐겨찾기 동기화 훅

  // 최초 로드 시 내 정보 가져오기
  useEffect(() => {
    const fetchMe = async () => {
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
      } catch {
        setMe(null);
      } finally {
        setLoadingMe(false);
      }
    };
    fetchMe();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
      setMe(null);
      setMypageOpen(false);

      // ✅ 로그아웃 후 즐겨찾기/로그인 전역 상태 초기화
      await refreshFavorites();
    } catch {
      // TODO: 에러 처리
    }
  };

  return (
    <>
      {/* 상단: 로고 + 로그인/로그아웃 영역 */}
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        {/* 로고 */}
        <a
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            textDecoration: 'none',
            color: '#000',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 800 }}>문화의 세상</span>
        </a>

        {/* 오른쪽: 로그인 전/후 UI */}
        {loadingMe ? (
          <div style={{ fontSize: 13, color: '#666' }}>불러오는 중...</div>
        ) : me ? (
          // 로그인 O
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 14,
            }}
          >
            <span>
              <strong style={{ fontSize: 20 }}>{me.nickname}</strong> 님
            </span>
            <button
              type="button"
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                border: '1px solid #ccc',
                backgroundColor: '#fff',
                cursor: 'pointer',
                fontSize: 13,
              }}
              onClick={() => setMypageOpen(true)}
            >
              회원수정
            </button>
            <button
              type="button"
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                border: '1px solid #111',
                backgroundColor: '#111',
                color: '#fff',
                cursor: 'pointer',
                fontSize: 13,
              }}
              onClick={handleLogout}
            >
              로그아웃
            </button>
          </div>
        ) : (
          // 로그인 X
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            style={{
              padding: '8px 14px',
              borderRadius: 999,
              border: '1px solid #111',
              backgroundColor: '#111',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            로그인 / 회원가입
          </button>
        )}
      </div>

      {/* 로그인/회원가입 모달 */}
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={async () => {
          // 로그인/회원가입 성공 후 내 정보 다시 조회해서 헤더 갱신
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

            // ✅ 로그인 성공 후 즐겨찾기 전역 상태도 현재 사용자 기준으로 다시 불러오기
            await refreshFavorites();
          } catch {
            setMe(null);
          }
        }}
      />

      {/* 마이페이지 팝업 */}
      <Modification
        open={mypageOpen}
        onClose={() => setMypageOpen(false)}
        onUpdated={(updated) => {
          setMe(updated);
          if (!updated) {
            setMypageOpen(false);
          }
        }}
      />
    </>
  );
}
