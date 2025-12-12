'use client';

import React, { useEffect, useRef } from 'react';

type KakaoMapProps = {
  lat: number;
  lng: number;
  level?: number;
  height?: number | string;
};

const KAKAO_SDK_URL =
  '//dapi.kakao.com/v2/maps/sdk.js?appkey=d52daa1c41c07f80810fbc61eca944d3&autoload=false';

declare global {
  interface Window {
    kakao: any;
  }
}

export default function KakaoMap({
  lat,
  lng,
  level = 3,
  height = 260,
}: KakaoMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const loadMap = () => {
      if (!window.kakao || !window.kakao.maps || !mapRef.current) return;

      const center = new window.kakao.maps.LatLng(lat, lng);
      const map = new window.kakao.maps.Map(mapRef.current, {
        center,
        level,
      });

      const marker = new window.kakao.maps.Marker({
        position: center,
      });
      marker.setMap(map);
    };

    const scriptId = 'kakao-map-sdk';

    if (window.kakao && window.kakao.maps) {
      window.kakao.maps.load(loadMap);
      return;
    }

    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = KAKAO_SDK_URL;
      script.onload = () => {
        window.kakao.maps.load(loadMap);
      };
      document.head.appendChild(script);
    } else {
      script.addEventListener('load', () => {
        window.kakao.maps.load(loadMap);
      });
    }
  }, [lat, lng, level]);

  return (
    <div
      ref={mapRef}
      style={{
        width: '100%',
        height,
        borderRadius: 8,
        border: '1px solid #eee',
      }}
    />
  );
}
