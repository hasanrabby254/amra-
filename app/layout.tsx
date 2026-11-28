import type { Metadata, Viewport } from 'next';
import { Hind_Siliguri, Noto_Sans_Bengali, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind',
  display: 'swap',
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-bn',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0F6E65' },
    { media: '(prefers-color-scheme: dark)', color: '#141615' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'আমরা — দুইজনের নিজস্ব কথা বলার জায়গা',
  description:
    'শুধু দুইজন কাছের মানুষের জন্য শান্ত, ব্যক্তিগত ও নিরাপদ যোগাযোগের অ্যাপ। তাড়াহুড়ো নয়, পরস্পরের অবস্থা বুঝে কথা বলুন।',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'আমরা',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'আমরা — দুইজনের নিজস্ব কথা বলার জায়গা',
    description:
      'শুধু দুইজন কাছের মানুষের জন্য শান্ত, ব্যক্তিগত ও নিরাপদ যোগাযোগের অ্যাপ।',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'আমরা (Amra)',
    description:
      'শুধু দুইজন কাছের মানুষের জন্য শান্ত, ব্যক্তিগত ও নিরাপদ যোগাযোগের অ্যাপ।',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="bn"
      className={`${hindSiliguri.variable} ${notoBengali.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="font-[family-name:var(--font-hind),var(--font-noto-bn),sans-serif] antialiased selection:bg-[#0F6E65]/20 selection:text-[#0F6E65] dark:selection:bg-[#2DD4BF]/20 dark:selection:text-[#2DD4BF]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
