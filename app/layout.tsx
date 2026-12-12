import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { AuthProvider } from '@/context/AuthContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AIChatDrawer } from '@/components/AIChatDrawer';

export const metadata: Metadata = {
  title: 'ElectraPath — AI-Powered EV Charging Intelligence & Reservation Platform',
  description:
    'ElectraPath is an intelligent EV charging decision and reservation platform that calculates real battery reachability, predicts queue waiting times, and reserves your charging slot.',
  keywords: [
    'ElectraPath',
    'EV charging',
    'EV reachability',
    'battery calculation',
    'queue prediction',
    'charging slot booking',
    'Razorpay EV payment',
  ],
  openGraph: {
    title: 'ElectraPath — The Smarter Path to Your Charge',
    description: 'Know you can reach it. Know it will be ready.',
    url: 'https://electrapath.app',
    siteName: 'ElectraPath',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen flex flex-col antialiased selection:bg-emerald-500 selection:text-white">
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
              <AIChatDrawer />
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
