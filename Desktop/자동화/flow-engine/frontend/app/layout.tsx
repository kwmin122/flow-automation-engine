import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { TopNav } from '@/components/layout/TopNav';

export const metadata: Metadata = {
  title: 'Flow Engine',
  description: 'Visual workflow automation platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-cream min-h-screen">
        <Providers>
          <TopNav />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
