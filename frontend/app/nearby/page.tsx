'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  lat: number;
  lng: number;
};

type FavoritePayload = {
  seq: number;
  title: string;
  thumbnail: string;
  realmName: string;
  lat: number;
  lng: number;
  area: string;
  sigungu: string;
  place: string;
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

export default function NearbyPage() {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [map, setMap] = useState<any>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [searchText, setSearchText] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [nearbyItems, setNearbyItems] = useState<CultureItem[]>([]);
  const markersRef = useRef<any[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);

  // ✅ 전역 즐겨찾기 상태 사용
  const { favoriteSeqs, isLoggedIn, toggleFavorite } = useFavorites();

  // 상세 패널 상태
  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<CultureItem | null>(null);
  const detailMapRef = useRef<HTMLDivElement | null>(null);
  const [mapKey, setMapKey] = useState(0);

  // Kakao SDK + 지도 초기화
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const init = () => {
      const { kakao } = window;
      if (!mapRef.current) return;

      const m = new kakao.maps.Map(mapRef.current, {
        center: new kakao.maps.LatLng(37.5665, 126.978),
        level: 4,
      });
      setMap(m);

      const myMarkerImage = new kakao.maps.MarkerImage(
        'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/marker_red.png',
        new kakao.maps.Size(64, 69),
        { offset: new kakao.maps.Point(27, 69) },
      );

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            const loc = new kakao.maps.LatLng(lat, lng);
            m.setCenter(loc);
            setCenter({ lat, lng });

            const marker = new kakao.maps.Marker({
              position: loc,
              image: myMarkerImage,
            });
            marker.setMap(m);

            loadNearbyCultures(lat, lng, m);
          },
          () => {},
        );
      }
    };

    const w = window as any;
    const scriptId = 'kakao-map-sdk-nearby';
    if (w.kakao && w.kakao.maps && w.kakao.maps.services) {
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

    // 즐겨찾기 초기값은 FavoritesProvider 쪽에서 이미 로딩
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 검색 자동완성
  useEffect(() => {
    if (!searchText.trim()) {
      setSuggestions([]);
      return;
    }
    if (typeof window === 'undefined') return;

    const w: any = window;
    if (!w.kakao || !w.kakao.maps || !w.kakao.maps.services) return;

    const ps = new w.kakao.maps.services.Places();

    const timer = setTimeout(() => {
      ps.keywordSearch(
        searchText,
        (data: any[], status: string) => {
          if (status === w.kakao.maps.services.Status.OK) {
            setSuggestions(data.slice(0, 5));
          } else {
            setSuggestions([]);
          }
        },
        { size: 5 },
      );
    }, 250);

    return () => clearTimeout(timer);
  }, [searchText]);

  // 주변 문화정보 불러오기 + 마커/인포윈도우
  const loadNearbyCultures = async (
    lat: number,
    lng: number,
    mapInstance?: any,
  ) => {
    try {
      setLoadingNearby(true);
      const res = await fetch(
        `${API_BASE}/api/cultures/nearby?lat=${lat}&lng=${lng}&radius=3000`,
      );
      if (!res.ok) throw new Error('nearby error');
      const json: CultureItem[] = await res.json();
      setNearbyItems(json);

      const { kakao } = window as any;
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];

      const targetMap = mapInstance || map;
      if (targetMap && kakao && kakao.maps) {
        const infowindow = new kakao.maps.InfoWindow({ removable: true });

        json.forEach((item) => {
          const pos = new kakao.maps.LatLng(item.lat, item.lng);
          const marker = new kakao.maps.Marker({
            position: pos,
          });
          marker.setMap(targetMap);
          markersRef.current.push(marker);

          const content = `
            <div style="padding:8px 10px; font-size:13px;">
              <div style="font-weight:600; margin-bottom:4px;">${item.title}</div>
              <div>${item.area} ${item.sigungu} ${item.place}</div>
              <div style="font-size:12px; color:#777; margin-top:4px;">
                ${item.startDate} ~ ${item.endDate}
              </div>
            </div>
          `;

          kakao.maps.event.addListener(marker, 'click', () => {
            infowindow.setContent(content);
            infowindow.open(targetMap, marker);
            setSelected(item);
            setDetailOpen(true);
            setMapKey((k) => k + 1);
          });
        });
      }
    } catch {
      setNearbyItems([]);
    } finally {
      setLoadingNearby(false);
    }
  };

  // 자동완성 항목 클릭 시
  const handleSelectSuggestion = (place: any) => {
    const { kakao } = window as any;
    const lat = Number(place.y);
    const lng = Number(place.x);
    const loc = new kakao.maps.LatLng(lat, lng);

    if (map) {
      map.setCenter(loc);
      const marker = new kakao.maps.Marker({ position: loc });
      marker.setMap(map);
    }
    setCenter({ lat, lng });
    setSearchText(place.place_name);
    setSuggestions([]);

    loadNearbyCultures(lat, lng);
  };

  // 위치 재설정(내 위치)
  const resetToMyLocation = () => {
    if (!map || typeof window === 'undefined') return;
    const { kakao } = window as any;

    const myMarkerImage = new kakao.maps.MarkerImage(
      'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/marker_red.png',
      new kakao.maps.Size(64, 69),
      { offset: new kakao.maps.Point(27, 69) },
    );

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const loc = new kakao.maps.LatLng(lat, lng);
          map.setCenter(loc);
          setCenter({ lat, lng });

          const marker = new kakao.maps.Marker({
            position: loc,
            image: myMarkerImage,
          });
          marker.setMap(map);

          setSearchText('');
          setSuggestions([]);

          loadNearbyCultures(lat, lng);
        },
        () => {},
      );
    }
  };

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
      const scriptId = 'kakao-map-sdk-detail-nearby';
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
      <main style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>
          내 주변 문화
        </h1>

        {/* 검색 + 내 위치 버튼 */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="주소, 역, 랜드마크 검색"
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid #ccc',
              }}
            />
            {suggestions.length > 0 && (
              <ul
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: '#fff',
                  border: '1px solid #ddd',
                  borderTop: 'none',
                  maxHeight: 220,
                  overflowY: 'auto',
                  zIndex: 10,
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                }}
              >
                {suggestions.map((s) => (
                  <li
                    key={s.id}
                    onClick={() => handleSelectSuggestion(s)}
                    style={{
                      padding: '8px 10px',
                      cursor: 'pointer',
                      borderTop: '1px solid #eee',
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 600 }}>
                      {s.place_name}
                    </div>
                    <div style={{ fontSize: 12, color: '#666' }}>
                      {s.road_address_name || s.address_name}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={resetToMyLocation}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #ccc',
              backgroundColor: '#fff',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            내 위치로
          </button>
        </div>

        {/* 지도 */}
        <div
          ref={mapRef}
          style={{
            width: '100%',
            height: 420,
            borderRadius: 12,
            border: '1px solid #eee',
            marginBottom: 16,
          }}
        />

        {/* 주변 문화 카드 목록 */}
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>
          내 주변 3km 문화 정보
        </h2>
        {loadingNearby && <div>내 주변 정보를 불러오는 중...</div>}
        {!loadingNearby && nearbyItems.length === 0 && center && (
          <div>주변 3km 이내 문화 정보가 없습니다.</div>
        )}
        {!loadingNearby && nearbyItems.length > 0 && (
          <section
            style={{
              marginTop: 8,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {nearbyItems.map((item) => {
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
                        lat: item.lat,
                        lng: item.lng,
                        area: item.area,
                        sigungu: item.sigungu,
                        place: item.place,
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
                    <div style={{ fontSize: 13, color: '#444' }}>
                      {item.area} {item.sigungu} {item.place}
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
