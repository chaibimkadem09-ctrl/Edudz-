import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'EduDz | رفيق الأستاذ من التحضير إلى التقييم',
  description: 'منصة تربوية جزائرية للتحضير والتقييم وتطوير الموارد التعليمية بالذكاء الاصطناعي.'
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
