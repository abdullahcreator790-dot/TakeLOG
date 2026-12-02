import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { WorkspaceProvider } from '@/components/WorkspaceProvider';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

export const viewport: Viewport = {
  themeColor: '#101114',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'TAKELOG — Your Creative Production Memory',
  description:
    'Organize video projects, individual shots, prompts, characters, multiple takes, and production costs in one local-first studio workspace.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'TAKELOG',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'TAKELOG — Your Creative Production Memory',
    description:
      'Organize video projects, individual shots, prompts, characters, multiple takes, and production costs in one local-first studio workspace.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TAKELOG — Your Creative Production Memory',
    description:
      'Organize video projects, individual shots, prompts, characters, multiple takes, and production costs in one local-first studio workspace.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark ${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6] font-[family-name:var(--font-sans)] antialiased selection:bg-violet-600/25 selection:text-violet-200"
        suppressHydrationWarning
      >
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
