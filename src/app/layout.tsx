import { Suspense } from 'react';

import type { Metadata } from 'next';

import { AppSidebar, AppSidebarFallback } from '@/components/overview/app-sidebar';
import { appFont } from '@/lib/fonts';

import './globals.css';

export const metadata: Metadata = {
  title: '몬스터 밸런스 보드',
  description: '레벨 디자이너용 몬스터 밸런스 보드',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${appFont.variable} h-full antialiased`}>
      <body className="flex min-h-full bg-ak-bg-canvas">
        {/* Figma: the sidebar runs the full height; here it stays in view while the page scrolls. */}
        <div className="sticky top-0 h-dvh shrink-0">
          <Suspense fallback={<AppSidebarFallback />}>
            <AppSidebar />
          </Suspense>
        </div>
        {children}
      </body>
    </html>
  );
}
