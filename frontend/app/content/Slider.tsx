'use client';

import React, { useEffect, useMemo, useState } from 'react';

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

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

export default function Slider() {
  const [items, setItems] = useState<CultureItem[]>([]);
  const [index, setIndex] = useState(0);

  // 전체 데이터 불러오기
  useEffect(() => {
    fetch(`${API_BASE}/api/cultures/all`)
      .then((res) => res.json())
      .then((json: CultureItem[]) => setItems(json))
      .catch(() => {});
  }, []);

  // 운영기간(날수) 긴 순 정렬된 상위 10개
  const sorted = useMemo(() => {
    const parse = (d: string) =>
      d && d.length === 8 ? new Date(
        Number(d.substring(0, 4)),
        Number(d.substring(4, 6)) - 1,
        Number(d.substring(6, 8))
      ).getTime() : NaN;

    return [...items]
      .map((it) => {
        const s = parse(it.startDate);
        const e = parse(it.endDate);
        const days =
          !isNaN(s) && !isNaN(e) ? Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24))) : 0;
        return { ...it, durationDays: days };
      })
      .sort((a, b) => b.durationDays - a.durationDays)
      .slice(0, 10);
  }, [items]);

  // 5초마다 자동 슬라이드
  useEffect(() => {
    if (sorted.length === 0) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % sorted.length);
    }, 5000);
    return () => clearInterval(id);
  }, [sorted]);

  if (sorted.length === 0) {
    return <div>로딩 중이거나 데이터가 없습니다.</div>;
  }

  const current = sorted[index];

  const goPrev = () => {
    setIndex((prev) => (prev - 1 + sorted.length) % sorted.length);
  };
  const goNext = () => {
    setIndex((prev) => (prev + 1) % sorted.length);
  };

  return (
    <section
      style={{
        marginBottom: 32,
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        display: 'flex',
        gap: 16,
        alignItems: 'stretch',
      }}
    >
      {/* 이미지 영역 */}
      <div style={{ flex: 3, position: 'relative' }}>
        {current.thumbnail && (
          <img
            src={current.thumbnail}
            alt={current.title}
            style={{
                width: '100%',
                height: 320,          // 260 → 320 정도로 컨테이너 키우기
                borderRadius: 8,
                objectFit: 'contain', // 이미지 전체 보이게
                backgroundColor: '#ffffffff', // 여백 배경색(원하면 #fff 로 변경)
            }}
            />
        )}
        {/* 좌우 버튼 */}
        <button
          type="button"
          onClick={goPrev}
          style={{
            position: 'absolute',
            top: '50%',
            left: 8,
            transform: 'translateY(-50%)',
            borderRadius: '50%',
            width: 32,
            height: 32,
            border: 'none',
            backgroundColor: 'rgba(0,0,0,0.4)',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          ‹
        </button>
        <button
          type="button"
          onClick={goNext}
          style={{
            position: 'absolute',
            top: '50%',
            right: 8,
            transform: 'translateY(-50%)',
            borderRadius: '50%',
            width: 32,
            height: 32,
            border: 'none',
            backgroundColor: 'rgba(0,0,0,0.4)',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          ›
        </button>
      </div>

      {/* 정보 영역 */}
      <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: 8 }}>
        
        <div style={{ marginTop:10, fontSize: 12, color: '#777' }}>
          {index + 1} / {sorted.length}
        </div>
        <div style={{marginTop: 50, fontSize: 15, color: '#666' }}>{current.realmName}</div>
        <div style={{ fontSize: 25, fontWeight: 700 }}>{current.title}</div>
        <div style={{marginTop: 10, fontSize: 14, color: '#444' }}>
          위치: {current.area} {current.sigungu} {current.place}
        </div>
        <div style={{marginTop: 10, fontSize: 14, color: '#444' }}>
          기간: {current.startDate} ~ {current.endDate}
        </div>
      </div>
    </section>
  );
}
