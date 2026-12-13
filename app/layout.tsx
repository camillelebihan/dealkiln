import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { SIGN_IN_REQUIRED } from '@/lib/auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dealkiln',
  description: 'Startup database, deal-flow pipeline and ecosystem dashboard.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,400;0,500;0,600;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        <Header signInRequired={SIGN_IN_REQUIRED} />
        {children}
        <Footer />
      </body>
    </html>
  );
}
