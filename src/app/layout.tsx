import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: 'Repz Gym — Smart Gym Management & Automation',
    template: '%s | Repz Gym',
  },
  description:
    'Single-gym management website, member portal, manual bKash/Nagad verification, QR attendance, and automation platform.',
  openGraph: {
    title: 'Repz Gym — Smart Gym Management & Automation',
    description:
      'Join Repz Gym online with personal bKash/Nagad verification, QR attendance pass, and smart member portal.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-background text-foreground selection:bg-primary/25 selection:text-foreground min-h-screen font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
        <Toaster />
      </body>
    </html>
  );
}
