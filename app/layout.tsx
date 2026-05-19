import './globals.css';
import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import TourShell from '@/components/tour/TourShell';
import SuiProvider from '@/components/sui/SuiProvider';

const inter = Inter({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap', weight: ['400', '500'] });

export const metadata: Metadata = {
  title: 'MemTube — Verifiable Memory for AI Video Agents',
  description: 'AI creator agent with long-term memory, verifiable assets, and multi-agent production workflows on Walrus.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${jetbrains.variable} bg-[#10131a] text-[#e1e2eb] font-sans antialiased`}>
        <SuiProvider>
          <TourShell>
            <Header />
            <Sidebar />
            <main className="ml-60 pt-16 min-h-screen">
              {children}
            </main>
          </TourShell>
        </SuiProvider>
      </body>
    </html>
  );
}
