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

type PagedResult = {
  content: CultureItem[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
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

type FavoritePayload = {
  seq: number;
  title: string;
  thumbnail: string;
  realmName: string;
};

export default function NationwidePage() {
  const [category, setCategory] = useState<string>('');
  const [area, setArea] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [size] = useState<number>(12);
  const [data, setData] = useState<PagedResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [allItems, setAllItems] = useState<CultureItem[]>([]);

  // ✅ 전역 즐겨찾기 상태 사용
  const { favoriteSeqs, isLoggedIn, toggleFavorite } = useFavorites();

  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<CultureItem | null>(null);

  const mapRef = useRef<HTMLDivElement | null>(null);
  const [mapKey, setMapKey] = useState(0);

  useEffect(() => {
    fetch(`${API_BASE}/api/cultures/all`)
      .then((res) => res.json())
      .then((json: CultureItem[]) => setAllItems(json))
      .catch(() => {});

    // 로그인 여부 + 즐겨찾기 초기값은 FavoritesProvider 쪽에서 이미 처리
  }, []);

  const { dynamicCategories, counts } = useMemo(() => {
    const map = new Map<string, number>();

    allItems.forEach((item) => {
      const name = item.realmName || '기타';
      map.set(name, (map.get(name) || 0) + 1);
    });

    const categories = Array.from(map.keys()).sort();
    return { dynamicCategories: categories, counts: map };
  }, [allItems]);

  const totalCount = allItems.length;

  // 메인 목록 (백엔드 페이징 API)
  useEffect(() => {
    const params = new URLSearchParams({
      category,
      area,
      keyword,
      page: String(page),
      size: String(size),
    });

    setLoading(true);
    setError(null);

    fetch(`${API_BASE}/api/cultures?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: PagedResult) => setData(json))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [category, area, keyword, page, size]);

  const onChangeCategory = (value: string) => {
    setCategory(value);
    setPage(0);
  };

  const onSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
  };

  const formatCount = (n: number | undefined) =>
    n == null ? '' : `${n.toLocaleString()}건`;

  // 상세 패널 열릴 때 지도 초기화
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

    const scriptId = 'kakao-map-sdk-detail';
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
    <main style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>
        전국 문화 정보
      </h1>

      {/* 카테고리 탭 */}
      <div
        style={{
          marginBottom: 16,
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <button
          onClick={() => onChangeCategory('')}
          style={{
            padding: '10px 18px',
            minWidth: 120,
            borderRadius: 12,
            border: category === '' ? '2px solid #111' : '1px solid #ccc',
            backgroundColor: category === '' ? '#111' : '#fff',
            color: category === '' ? '#fff' : '#111',
            fontSize: 14,
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div>전체</div>
          <div
            style={{
              fontSize: 12,
              color: category === '' ? '#ffebe0' : '#c00',
            }}
          >
            {formatCount(totalCount)}
          </div>
        </button>

        {dynamicCategories.map((name) => (
          <button
            key={name}
            onClick={() => onChangeCategory(name)}
            style={{
              padding: '10px 18px',
              minWidth: 120,
              borderRadius: 12,
              border: category === name ? '2px solid #111' : '1px solid #ccc',
              backgroundColor: category === name ? '#111' : '#fff',
              color: category === name ? '#fff' : '#111',
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div>{name}</div>
            <div
              style={{
                fontSize: 12,
                color: category === name ? '#ffebe0' : '#c00',
              }}
            >
              {formatCount(counts.get(name))}
            </div>
          </button>
        ))}
      </div>

      {/* 검색 폼 */}
      <form
        onSubmit={onSubmitSearch}
        style={{
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <input
          placeholder="지역 (예: 서울)"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          style={{ padding: 6, minWidth: 140 }}
        />
        <input
          placeholder="검색어 (제목)"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ padding: 6, minWidth: 180 }}
        />
        <button type="submit" style={{ padding: '6px 12px', cursor: 'pointer' }}>
          검색
        </button>
      </form>

      {loading && !data && <div>불러오는 중...</div>}
      {error && <div style={{ color: 'red' }}>에러: {error}</div>}

      {data && data.content.length === 0 && !loading && (
        <div>데이터가 없습니다.</div>
      )}

      {data && data.content.length > 0 && (
        <>
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {data.content.map((item) => {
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
                      const payload: FavoritePayload = {
                        seq: item.seq,
                        title: item.title,
                        thumbnail: item.thumbnail,
                        realmName: item.realmName,
                      };
                      toggleFavorite(payload);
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
                        height: 200,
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
          </section>

          {/* 페이지네이션 + 페이지 검색 */}
          <div
            style={{
              marginTop: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                이전
              </button>
              <span>
                {page + 1} / {data.totalPages || 1}
              </span>
              <button
                disabled={page + 1 >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                다음
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget as HTMLFormElement;
                const input = form.elements.namedItem(
                  'pageJump',
                ) as HTMLInputElement;
                const raw = parseInt(input.value, 10);
                if (!data || isNaN(raw)) return;

                const maxPage = data.totalPages || 1;
                const clamped = Math.min(Math.max(raw, 1), maxPage);
                setPage(clamped - 1);
              }}
              style={{ display: 'flex', gap: 6, alignItems: 'center' }}
            >
              <span style={{ fontSize: 13 }}>페이지 이동</span>
              <input
                name="pageJump"
                type="number"
                min={1}
                max={data.totalPages || 1}
                defaultValue={page + 1}
                style={{ width: 60, padding: 4, fontSize: 13 }}
              />
              <span style={{ fontSize: 13 }}> / {data.totalPages || 1}</span>
              <button
                type="submit"
                style={{ padding: '4px 8px', fontSize: 13 }}
              >
                이동
              </button>
            </form>
          </div>
        </>
      )}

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
    </main>
  );
}
