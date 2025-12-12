'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

type FavoriteSeq = number;

type FavoritesContextValue = {
  favoriteSeqs: Set<FavoriteSeq>;
  isLoggedIn: boolean;
  loading: boolean;
  toggleFavorite: (payload: {
    seq: number;
    title: string;
    thumbnail: string;
    realmName: string;
    lat?: number;
    lng?: number;
    area?: string;
    sigungu?: string;
    place?: string;
  }) => Promise<void>;
  refreshFavorites: () => Promise<void>;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteSeqs, setFavoriteSeqs] = useState<Set<FavoriteSeq>>(
    new Set(),
  );
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  // 로그인/즐겨찾기 전체 다시 불러오기
  const refreshFavorites = useCallback(async () => {
    try {
      const meRes = await fetch(`${API_BASE}/api/auth/me`, {
        credentials: 'include',
      });
      if (!meRes.ok) {
        setIsLoggedIn(false);
        setFavoriteSeqs(new Set()); // ✅ 비로그인일 땐 항상 비우기
        return;
      }
      setIsLoggedIn(true);

      const favRes = await fetch(`${API_BASE}/api/favorites`, {
        credentials: 'include',
      });
      if (!favRes.ok) {
        setFavoriteSeqs(new Set());
        return;
      }
      const json: { seq: number }[] = await favRes.json();
      setFavoriteSeqs(new Set(json.map((f) => f.seq)));
    } catch {
      setIsLoggedIn(false);
      setFavoriteSeqs(new Set());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshFavorites();
  }, [refreshFavorites]);

  // ✅ 여기 구현이 핵심
  const toggleFavorite = useCallback(
    async (item: {
      seq: number;
      title: string;
      thumbnail: string;
      realmName: string;
      lat?: number;
      lng?: number;
      area?: string;
      sigungu?: string;
      place?: string;
    }) => {
      if (!isLoggedIn) {
        alert('로그인을 해야 즐겨찾기할 수 있습니다.');
        return;
      }

      const isFavNow = favoriteSeqs.has(item.seq);

      try {
        if (isFavNow) {
          // 삭제
          const res = await fetch(`${API_BASE}/api/favorites/${item.seq}`, {
            method: 'DELETE',
            credentials: 'include',
          });
          if (!res.ok) return;

          setFavoriteSeqs((prev) => {
            const next = new Set(prev); // ✅ 새 Set 생성
            next.delete(item.seq);
            return next;
          });
        } else {
          // 추가
          const res = await fetch(`${API_BASE}/api/favorites`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(item),
          });
          if (!res.ok) return;

          setFavoriteSeqs((prev) => {
            const next = new Set(prev); // ✅ 새 Set 생성
            next.add(item.seq);
            return next;
          });
        }
      } catch {
        // TODO: 에러 처리
      }
    },
    [favoriteSeqs, isLoggedIn], // ✅ 이 의존성도 꼭 있어야 함
  );

  return (
    <FavoritesContext.Provider
      value={{ favoriteSeqs, isLoggedIn, loading, toggleFavorite, refreshFavorites }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error('useFavorites는 FavoritesProvider 안에서만 사용해야 합니다.');
  }
  return ctx;
}
