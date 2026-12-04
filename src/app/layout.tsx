import type { Metadata } from 'next';
import { appFont } from '@/lib/fonts';

import './globals.css';

export const metadata: Metadata = {
  title: '몬스터 밸런스 보드',
  description: '레벨 디자이너용 몬스터 밸런스 보드',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${appFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
