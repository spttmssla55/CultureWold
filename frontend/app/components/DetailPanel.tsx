'use client';

import React, { useEffect, useRef, useState } from 'react';

export type CultureItem = {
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

type Props = {
  open: boolean;
  item: CultureItem | null;
  onClose: () => void;
};

const KAKAO_SDK_URL =
  '//dapi.kakao.com/v2/maps/sdk.js?appkey=d52daa1c41c07f80810fbc61eca944d3&libraries=services&autoload=false';

declare global {
  interface Window {
    kakao: any;
  }
}

export default function DetailPanel({ open, item, onClose }: Props) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [loadKey, setLoadKey] = useState(0); // 패널 열릴 때마다 지도 초기화용

  // 패널이 열릴 때마다 loadKey 증가
  useEffect(() => {
    if (open && item) {
      setLoadKey((k) => k + 1);
    }
  }, [open, item]);

  // 지도 + 장소 검색
  useEffect(() => {
    if (!open || !item) return;
    if (typeof window === 'undefined') return;
    if (!mapRef.current) return;

    const initMap = () => {
      const { kakao } = window;
      if (!kakao || !kakao.maps || !kakao.maps.services) return;

      const map = new kakao.maps.Map(mapRef.current!, {
        center: new kakao.maps.LatLng(37.5665, 126.978), // 초기값: 서울
        level: 3,
      });

      const ps = new kakao.maps.services.Places();

      const keyword = `${item.area} ${item.sigungu} ${item.place}`;

      ps.keywordSearch(
        keyword,
        (data: any[], status: string) => {
          if (status === kakao.maps.services.Status.OK && data.length > 0) {
            const first = data[0];
            const lat = Number(first.y);
            const lng = Number(first.x);

            const position = new kakao.maps.LatLng(lat, lng);
            map.setCenter(position);

            const marker = new kakao.maps.Marker({
              position,
            });
            marker.setMap(map);
          } else {
            // 검색 실패하면 기본 중심만 유지
          }
        },
      );
    };

    const scriptId = 'kakao-map-sdk-detail';

    if (window.kakao && window.kakao.maps && window.kakao.maps.services) {
      window.kakao.maps.load(initMap);
    } else {
      let script = document.getElementById(
        scriptId,
      ) as HTMLScriptElement | null;

      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = KAKAO_SDK_URL;
        script.onload = () => {
          window.kakao.maps.load(initMap);
        };
        document.head.appendChild(script);
      } else {
        script.addEventListener('load', () => {
          window.kakao.maps.load(initMap);
        });
      }
    }
  }, [open, item, loadKey]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: open ? 'auto' : 'none',
        zIndex: 90,
      }}
    >
      <div
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.45)',
          opacity: open ? 1 : 0,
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
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.25s ease-out',
          display: 'flex',
          flexDirection: 'column',
          padding: 32,
          overflowY: 'auto',
        }}
      >
        {item && (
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
                {item.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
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

            {item.thumbnail && (
              <img
                src={item.thumbnail}
                alt={item.title}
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
              {item.realmName}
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
                  {item.startDate} ~ {item.endDate}
                </dd>
              </div>
              <div style={{ marginBottom: 8 }}>
                <dt style={{ fontWeight: 600, display: 'inline' }}>
                  장소
                </dt>
                <dd style={{ display: 'inline', marginLeft: 8 }}>
                  {item.area} {item.sigungu} {item.place}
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
  );
}
