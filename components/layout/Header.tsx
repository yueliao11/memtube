'use client';

import { Bell, BookOpen } from 'lucide-react';
import WalletConnect from '@/components/sui/WalletConnect';
import { useTour } from '@/components/tour/TourContext';

export default function Header() {
  const { start } = useTour();

  return (
    <header className="fixed top-0 w-full z-50 flex justify-between items-center px-8 h-16 bg-[#10131a]/90 backdrop-blur-xl border-b border-white/10">
      <div className="flex items-center gap-8">
        <h1 className="text-2xl font-bold tracking-tighter text-gradient-primary">MemTube</h1>
        <nav className="hidden md:flex gap-6">
          <a href="#" className="text-[#bdc8d1] text-sm font-medium hover:text-[#8ed5ff] transition-colors">Explore</a>
          <a href="#" className="text-[#bdc8d1] text-sm font-medium hover:text-[#8ed5ff] transition-colors">Community</a>
        </nav>
      </div>
      <div className="flex items-center gap-3">
        <button className="p-2 rounded-full text-[#bdc8d1] hover:bg-white/5 hover:text-[#8ed5ff] transition-all">
          <Bell className="w-5 h-5" />
        </button>
        <button
          onClick={start}
          title="Feature Tour"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#8ed5ff]/25 text-[#8ed5ff] text-xs font-mono font-semibold hover:bg-[#8ed5ff]/10 hover:border-[#8ed5ff]/50 active:scale-95 transition-all"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Guide</span>
        </button>
        <div data-tour="wallet-connect">
          <WalletConnect />
        </div>
      </div>
    </header>
  );
}
