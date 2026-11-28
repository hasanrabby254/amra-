import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'আমরা: বাংলা মেসেঞ্জার ও অডিও-ভিডিও কল',
    short_name: 'আমরা',
    description: 'বন্ধু ও প্রিয়জনদের সাথে আলাদা প্রাইভেট চ্যাট, ভয়েস মেসেজ এবং সরাসরি অডিও ও ভিডিও কলের শান্ত মাধ্যম।',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#FAF7F2',
    theme_color: '#0F6E65',
    lang: 'bn',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
