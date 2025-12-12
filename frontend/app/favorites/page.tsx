'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useFavorites } from '../contexts/FavoritesContext';

type FavoriteItem = {
  id: number;
  seq: number;
  title: string;
  thumbnail: string;
  realmName: string;
  startDate?: string;
  endDate?: string;
  lat?: number;
  lng?: number;
  area?: string;
  sigungu?: string;
  place?: string;
};

declare global {
  interface Window {
    kakao: any;
  }
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

const KAKAO_SDK_URL =
  '//dapi.kakao.com/v2/maps/sdk.js?appkey=d52daa1c41c07f80810fbc61eca944d3&libraries=services&autoload=false';

export default function FavoritesPage() {
  const pathname = usePathname();
  const router = useRouter();
  const { refreshFavorites, isLoggedIn, loading } = useFavorites();

  const mapRef = useRef<HTMLDivElement | null>(null);
  const [map, setMap] = useState<any>(null);
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [category, setCategory] = useState<string>('');
  const markersRef = useRef<any[]>([]);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<FavoriteItem | null>(null);
  const detailMapRef = useRef<HTMLDivElement | null>(null);
  const [mapKey, setMapKey] = useState(0);

  // ✅ 즐겨찾기 불러오기 (항상 쿠키 기반으로 서버가 로그인한 userId 기준으로 처리)
  const loadFavorites = async (cat?: string) => {
    const params = cat ? `?category=${encodeURIComponent(cat)}` : '';
    const res = await fetch(`${API_BASE}/api/favorites${params}`, {
      credentials: 'include',
    });
    if (!res.ok) {
      setItems([]);
      return;
    }
    const json: FavoriteItem[] = await res.json();
    setItems(json);
  };

  // ✅ 로그인 가드: 즐겨찾기 페이지 접근 시 체크
  useEffect(() => {
    if (loading) return; // 로그인 상태 아직 모를 때는 기다리기
    if (!isLoggedIn) {
      alert('로그인을 해야 합니다.');
      router.replace('/'); // 홈으로 이동
      return;
    }
    // 로그인 되어 있으면 현재 사용자 기준 즐겨찾기 로드
    loadFavorites();
    refreshFavorites();
  }, [loading, isLoggedIn, router, refreshFavorites]);

  // 경로가 /favorites 로 바뀔 때마다 재로딩 (이미 로그인 가드가 있으므로 추가 보완용)
  useEffect(() => {
    if (pathname === '/favorites' && isLoggedIn && !loading) {
      loadFavorites();
      refreshFavorites();
    }
  }, [pathname, isLoggedIn, loading, refreshFavorites]);

  // Kakao 지도 초기화
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const init = () => {
      const { kakao } = window;
      if (!mapRef.current) return;

      const m = new kakao.maps.Map(mapRef.current, {
        center: new kakao.maps.LatLng(37.5665, 126.978),
        level: 6,
      });
      setMap(m);
    };

    const w = window as any;
    const scriptId = 'kakao-map-sdk-favorites';
    if (w.kakao && w.kakao.maps) {
      w.kakao.maps.load(init);
    } else {
      let script = document.getElementById(
        scriptId,
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = KAKAO_SDK_URL;
        script.onload = () => {
          w.kakao.maps.load(init);
        };
        document.head.appendChild(script);
      } else {
        script.addEventListener('load', () => {
          w.kakao.maps.load(init);
        });
      }
    }
  }, []);

  // 즐겨찾기/카테고리 변경 시 지도에 마커 찍기
  useEffect(() => {
    if (!map || typeof window === 'undefined') return;
    const { kakao } = window as any;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    if (!items.length) return;

    const bounds = new kakao.maps.LatLngBounds();

    items.forEach((item) => {
      if (!item.lat || !item.lng) return;
      const pos = new kakao.maps.LatLng(item.lat, item.lng);
      const marker = new kakao.maps.Marker({ position: pos });
      marker.setMap(map);
      markersRef.current.push(marker);
      bounds.extend(pos);

      kakao.maps.event.addListener(marker, 'click', () => {
        setSelected(item);
        setDetailOpen(true);
        setMapKey((k) => k + 1);
      });
    });

    if (!bounds.isEmpty()) {
      map.setBounds(bounds);
    }
  }, [items, map]);

  const categories = Array.from(
    new Set(items.map((i) => i.realmName).filter(Boolean)),
  );

  // 상세 패널 지도 초기화
  useEffect(() => {
    if (!detailOpen || !selected) return;
    if (typeof window === 'undefined') return;
    if (!detailMapRef.current) return;

    const initMap = () => {
      const { kakao } = window as any;
      if (!kakao || !kakao.maps) return;

      const map = new kakao.maps.Map(detailMapRef.current!, {
        center: new kakao.maps.LatLng(
          selected.lat || 37.5665,
          selected.lng || 126.978,
        ),
        level: 3,
      });

      if (selected.lat && selected.lng) {
        const position = new kakao.maps.LatLng(selected.lat, selected.lng);
        const marker = new kakao.maps.Marker({ position });
        marker.setMap(map);
        map.setCenter(position);
      }
    };

    const w = window as any;
    if (w.kakao && w.kakao.maps) {
      w.kakao.maps.load(initMap);
    } else {
      const scriptId = 'kakao-map-sdk-detail-favorites';
      let script = document.getElementById(
        scriptId,
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = KAKAO_SDK_URL;
        script.onload = () => {
          w.kakao.maps.load(initMap);
        };
        document.head.appendChild(script);
      } else {
        script.addEventListener('load', () => {
          w.kakao.maps.load(initMap);
        });
      }
    }
  }, [detailOpen, selected, mapKey]);

  // 아직 로그인 여부 로딩 중이면 간단한 상태만 렌더링
  if (loading) {
    return (
      <main style={{ padding: 24 }}>
        <p>로그인 상태를 확인하는 중입니다...</p>
      </main>
    );
  }

  // isLoggedIn 이 false 인 경우는 위 useEffect 에서 이미 alert + redirect 했음
  // 여기서는 isLoggedIn === true 인 경우만 정상 렌더

  return (
    <>
      <main style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>
          즐겨찾기한 문화
        </h1>

        {/* 카테고리 탭 */}
        <div
          style={{
            marginBottom: 12,
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <button
            onClick={() => {
              setCategory('');
              loadFavorites('');
            }}
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              border: category === '' ? '2px solid #111' : '1px solid #ccc',
              backgroundColor: category === '' ? '#111' : '#fff',
              color: category === '' ? '#fff' : '#111',
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            전체
          </button>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => {
                setCategory(c);
                loadFavorites(c);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                border:
                  category === c ? '2px solid #111' : '1px solid #ccc',
                backgroundColor: category === c ? '#111' : '#fff',
                color: category === c ? '#fff' : '#111',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {/* 지도 */}
        <div
          ref={mapRef}
          style={{
            width: '100%',
            height: 360,
            borderRadius: 12,
            border: '1px solid #eee',
            marginBottom: 16,
          }}
        />

        {/* 즐겨찾기 카드들 */}
        {items.length === 0 && (
          <div>즐겨찾기한 문화 정보가 없습니다.</div>
        )}
        {items.length > 0 && (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {items.map((item) => (
              <article
                key={item.id}
                onClick={() => {
                  setSelected(item);
                  setDetailOpen(true);
                  setMapKey((k) => k + 1);
                }}
                style={{
                  border: '1px solid #eee',
                  borderRadius: 8,
                  overflow: 'hidden',
                  backgroundColor: '#fff',
                  position: 'relative',
                  cursor: 'pointer',
                }}
              >
                {/* 즐겨찾기 해제 버튼 */}
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const res = await fetch(
                        `${API_BASE}/api/favorites/${item.seq}`,
                        {
                          method: 'DELETE',
                          credentials: 'include',
                        },
                      );
                      if (!res.ok) {
                        console.error(
                          '즐겨찾기 삭제 실패',
                          res.status,
                          await res.text(),
                        );
                        return;
                      }

                      setItems((prev) =>
                        prev.filter((f) => f.seq !== item.seq),
                      );

                      await refreshFavorites();
                    } catch (err) {
                      console.error('즐겨찾기 삭제 중 오류', err);
                    }
                  }}
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    fontSize: 18,
                    color: '#c00',
                    zIndex: 2,
                  }}
                  aria-label="즐겨찾기 해제"
                >
                  ✕
                </button>

                {item.thumbnail && (
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    style={{
                      width: '100%',
                      height: 160,
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                )}
                <div style={{ padding: '8px 12px' }}>
                  <div style={{ fontSize: 12, color: '#666' }}>
                    {item.realmName}
                  </div>
                  <div
                    style={{
                      fontWeight: 600,
                      margin: '4px 0',
                      fontSize: 14,
                      lineHeight: 1.3,
                    }}
                  >
                    {item.title}
                  </div>
                  {item.area && (
                    <div style={{ fontSize: 13, color: '#444' }}>
                      {item.area} {item.sigungu} {item.place}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {/* 오른쪽 슬라이드 상세 패널 + 지도 */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: detailOpen ? 'auto' : 'none',
          zIndex: 90,
        }}
      >
        <div
          onClick={() => setDetailOpen(false)}
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
            opacity: detailOpen ? 1 : 0,
            transition: 'opacity 0.2s ease-out',
          }}
        />
        <aside
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            height: '100%',
            width: '60vw',
            maxWidth: 900,
            backgroundColor: '#fff',
            boxShadow: '-4px 0 12px rgba(0,0,0,0.15)',
            transform: detailOpen ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.25s ease-out',
            display: 'flex',
            flexDirection: 'column',
            padding: 32,
            overflowY: 'auto',
          }}
        >
          {selected && (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 16,
                }}
              >
                <h2 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>
                  {selected.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setDetailOpen(false)}
                  style={{
                    border: 'none',
                    background: 'none',
                    fontSize: 22,
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>

              {selected.thumbnail && (
                <img
                  src={selected.thumbnail}
                  alt={selected.title}
                  style={{
                    width: '100%',
                    maxHeight: 420,
                    objectFit: 'contain',
                    backgroundColor: '#f5f5f5',
                    borderRadius: 8,
                    marginBottom: 24,
                  }}
                />
              )}

              <div
                style={{ fontSize: 15, color: '#666', marginBottom: 12 }}
              >
                {selected.realmName}
              </div>

              {(selected.startDate || selected.area) && (
                <dl
                  style={{
                    fontSize: 15,
                    lineHeight: 1.9,
                    margin: 0,
                    marginBottom: 24,
                  }}
                >
                  {selected.area && (
                    <div style={{ marginBottom: 8 }}>
                      <dt
                        style={{ fontWeight: 600, display: 'inline' }}
                      >
                        장소
                      </dt>
                      <dd
                        style={{ display: 'inline', marginLeft: 8 }}
                      >
                        {selected.area} {selected.sigungu}{' '}
                        {selected.place}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  margin: '0 0 8px',
                }}
              >
                위치
              </h3>
              <div
                ref={detailMapRef}
                key={mapKey}
                style={{
                  width: '100%',
                  height: 400,
                  borderRadius: 8,
                  border: '1px solid #eee',
                }}
              />
            </>
          )}
        </aside>
      </div>
    </>
  );
}
