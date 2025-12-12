'use client';

import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useFavorites } from '../contexts/FavoritesContext'; // ✅ 경로 확인

type CultureItem = {
  seq: number;
  title: string;
  place: string;
  area: string;
  sigungu: string;
  startDate: string;
  endDate: string;
  thumbnail: string;
  realmName: string;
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

function shuffle<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function Today() {
  const [items, setItems] = useState<CultureItem[]>([]);
  const [seed, setSeed] = useState(0);
  const [loading, setLoading] = useState(false);

  const { favoriteSeqs, isLoggedIn, toggleFavorite } = useFavorites();

  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<CultureItem | null>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [mapKey, setMapKey] = useState(0);

  useEffect(() => {
    fetch(`${API_BASE}/api/cultures/today`)
      .then((res) => res.json())
      .then((json: CultureItem[]) => setItems(json))
      .catch(() => {});
  }, []);

  const recommended = useMemo(() => {
    if (items.length === 0) return [];
    const shuffled = shuffle(items);
    return shuffled.slice(0, 8);
  }, [items, seed]);

  useEffect(() => {
    if (!detailOpen || !selected) return;
    if (typeof window === 'undefined') return;
    if (!mapRef.current) return;

    const initMap = () => {
      const { kakao } = window;
      if (!kakao || !kakao.maps || !kakao.maps.services) return;

      const map = new kakao.maps.Map(mapRef.current!, {
        center: new kakao.maps.LatLng(37.5665, 126.978),
        level: 3,
      });

      const ps = new kakao.maps.services.Places();
      const keyword = `${selected.area} ${selected.sigungu} ${selected.place}`;

      ps.keywordSearch(keyword, (data: any[], status: string) => {
        if (status === kakao.maps.services.Status.OK && data.length > 0) {
          const first = data[0];
          const lat = Number(first.y);
          const lng = Number(first.x);
          const position = new kakao.maps.LatLng(lat, lng);
          map.setCenter(position);

          const marker = new kakao.maps.Marker({ position });
          marker.setMap(map);
        }
      });
    };

    const scriptId = 'kakao-map-sdk-today';
    const w = window as any;

    if (w.kakao && w.kakao.maps && w.kakao.maps.services) {
      w.kakao.maps.load(initMap);
    } else {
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

  return (
    <>
      <section
        style={{
          padding: 16,
          borderRadius: 12,
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          marginBottom: 32,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
            오늘의 문화 추천
          </h2>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setSeed((s) => s + 1);
              setTimeout(() => setLoading(false), 600);
            }}
            className="today-recommend-button"
          >
            <span
              className={
                'today-recommend-icon' + (loading ? ' spin' : '')
              }
            >
              ↻
            </span>
            <span>추천 다시 받기</span>
          </button>
        </div>

        {recommended.length === 0 && (
          <div>오늘 추천할 문화가 없습니다.</div>
        )}

        {recommended.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 16,
            }}
          >
            {recommended.map((item) => {
              const isFav = favoriteSeqs.has(item.seq);

              return (
                <article
                  key={item.seq}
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
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                >
                  {/* 북마크 버튼 */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      toggleFavorite({
                        seq: item.seq,
                        title: item.title,
                        thumbnail: item.thumbnail,
                        realmName: item.realmName,
                      });
                    }}
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      fontSize: 20,
                      color: isLoggedIn
                        ? isFav
                          ? '#f0b400'
                          : '#cccccc'
                        : '#cccccc',
                    }}
                    aria-label="즐겨찾기"
                  >
                    {isLoggedIn && isFav ? '★' : '☆'}
                  </button>

                  {item.thumbnail && (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      style={{
                        width: '100%',
                        height: 150,
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  )}
                  <div style={{ padding: '8px 10px' }}>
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
                    <div style={{ fontSize: 13, color: '#444' }}>
                      {item.area} {item.sigungu}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: '#777',
                        marginTop: 4,
                      }}
                    >
                      {item.startDate} ~ {item.endDate}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 오른쪽 슬라이드 상세 패널 + 지도 */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: detailOpen ? 'auto' : 'none', // ✅ 닫혀 있으면 클릭 막지 않게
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

              <dl
                style={{
                  fontSize: 15,
                  lineHeight: 1.9,
                  margin: 0,
                  marginBottom: 24,
                }}
              >
                <div style={{ marginBottom: 8 }}>
                  <dt style={{ fontWeight: 600, display: 'inline' }}>
                    기간
                  </dt>
                  <dd style={{ display: 'inline', marginLeft: 8 }}>
                    {selected.startDate} ~ {selected.endDate}
                  </dd>
                </div>
                <div style={{ marginBottom: 8 }}>
                  <dt style={{ fontWeight: 600, display: 'inline' }}>
                    장소
                  </dt>
                  <dd style={{ display: 'inline', marginLeft: 8 }}>
                    {selected.area} {selected.sigungu} {selected.place}
                  </dd>
                </div>
              </dl>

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
                ref={mapRef}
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
