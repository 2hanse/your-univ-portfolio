import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: '너의 대학은. — 정시 경쟁률 비교 데모',
  description:
    '샘플 데이터로 정시 모집단위를 탐색하고 경쟁률을 비교하는 공개 데모입니다.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
