import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import Toaster from '@/components/Toast';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: 'Agendamento dos blocos',
  robots: { index: false, follow: false },
  applicationName: 'Agendamento dos blocos',
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Blocos', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#0369a1',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/** Aplica o tema guardado antes de pintar, para não haver "flash" de claro/escuro. */
const TEMA = `try{var t=localStorage.getItem('tema');var d=t==='escuro'||(t!=='claro'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT" className={geist.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body className="antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
