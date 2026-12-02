import type { Metadata } from 'next';
import Toaster from '@/components/Toast';
import './globals.css';

export const metadata: Metadata = {
  title: 'Agendamento dos blocos',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}
        <Toaster />
      </body>
    </html>
  );
}
