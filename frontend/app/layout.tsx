// ❌ 'use client' 제거

import './globals.css';
import type { Metadata } from 'next';
import React from 'react';
import HeaderClient from './components/HeaderClient';
import { FavoritesProvider } from './contexts/FavoritesContext';

export const metadata: Metadata = {
  title: '문화의 세상',
  description: '전국 문화 정보 서비스',
};

// ✅ 클라이언트 Provider 래퍼 컴포넌트 분리
function ClientProviders({ children }: { children: React.ReactNode }) {
  'use client';
  return <FavoritesProvider>{children}</FavoritesProvider>;
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, system-ui, sans-serif',
          backgroundColor: '#f5f5f5',
        }}
      >
        <ClientProviders>
          {/* 헤더 */}
          <header
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 50,
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #e5e5e5',
            }}
          >
            <HeaderClient />

            <nav
              style={{
                borderTop: '1px solid #f0f0f0',
              }}
            >
              <div
                style={{
                  maxWidth: 1200,
                  margin: '0 auto',
                  padding: '8px 24px',
                  display: 'flex',
                  gap: 16,
                }}
              >
                <NavLink href="/nationwide" label="전국" />
                <NavLink href="/nearby" label="주변" />
                <NavLink href="/favorites" label="즐겨찾기" />
              </div>
            </nav>
          </header>

          {/* 메인 컨텐츠 */}
          <div style={{ minHeight: 'calc(100vh - 200px)' }}>{children}</div>
        </ClientProviders>
      </body>
    </html>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      style={{
        border: 'none',
        background: 'none',
        padding: '6px 10px',
        cursor: 'pointer',
        fontSize: 15,
        fontWeight: 500,
        textDecoration: 'none',
        color: '#111',
      }}
    >
      {label}
    </a>
  );
}
