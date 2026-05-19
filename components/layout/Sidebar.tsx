'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCurrentAccount, useDisconnectWallet } from '@mysten/dapp-kit';
import {
  LayoutDashboard, Database, Archive, GitBranch, Settings,
  HelpCircle, LogOut, BrainCircuit, PlusCircle, Radio, Layers
} from 'lucide-react';
import { useTour } from '@/components/tour/TourContext';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/memory', label: 'Memory Space', icon: Database },
  { href: '/assets', label: 'Assets', icon: Archive },
  { href: '/workflow', label: 'Workflow', icon: GitBranch },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { start } = useTour();
  const account = useCurrentAccount();
  const { mutate: disconnectWallet } = useDisconnectWallet();

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-64px)] w-60 bg-[#191c22] border-r border-white/10 flex flex-col p-3 z-40">
      <div className="flex items-center gap-3 mb-5 px-2 pt-1">
        <div className="w-9 h-9 rounded-lg bg-[#2f3aa3]/30 flex items-center justify-center border border-[#2f3aa3]/40">
          <BrainCircuit className="w-5 h-5 text-[#8ed5ff]" />
        </div>
        <div>
          <div className="text-sm font-semibold text-[#8ed5ff] leading-tight">MemTube</div>
          <div className="text-[10px] text-[#bdc8d1] uppercase tracking-widest font-mono">Agent Memory Workspace</div>
        </div>
      </div>

      <Link
        href="/channel/new"
        data-tour="new-channel"
        className="mb-5 w-full bg-[#1d2026] text-[#8ed5ff] font-semibold py-2.5 rounded-lg border border-[#8ed5ff]/20 hover:border-[#8ed5ff]/50 hover:bg-[#8ed5ff]/5 transition-all flex items-center justify-center gap-2 text-sm"
      >
        <PlusCircle className="w-4 h-4" />
        New Channel
      </Link>

      <nav data-tour="sidebar-nav" className="flex-1 flex flex-col gap-0.5">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium transition-all duration-150 ${
                active
                  ? 'bg-[#2f3aa3] text-[#a8afff]'
                  : 'text-[#bdc8d1] hover:bg-[#32353c] hover:text-[#e1e2eb]'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="font-mono text-xs tracking-wide">{label}</span>
            </Link>
          );
        })}

        {/* Secondary Links */}
        <div className="mt-3 pt-3 border-t border-white/5 space-y-0.5">
          <div className="text-[9px] text-[#87929a] uppercase font-mono tracking-widest px-3 mb-1">Quick Links</div>
          {[
            { href: `/channel/11111111-1111-1111-1111-111111111111`, label: 'Sui DeFi Radar', icon: Radio },
            { href: `/memory`, label: 'Memory Space', icon: Layers },
            { href: `/run/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa`, label: 'Latest Run', icon: GitBranch },
            { href: `/workflow/new`, label: 'New Run', icon: PlusCircle },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#87929a] hover:text-[#bdc8d1] hover:bg-[#32353c] transition-all"
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="font-mono truncate">{label}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className="mt-auto flex flex-col gap-0.5 border-t border-white/5 pt-3">
        <button
          onClick={start}
          className="flex items-center gap-3 px-3 py-2.5 text-[#bdc8d1] hover:text-[#8ed5ff] hover:bg-[#8ed5ff]/5 transition-all rounded-lg text-sm w-full text-left group"
        >
          <HelpCircle className="w-4 h-4 group-hover:animate-pulse" />
          <span className="font-mono text-xs tracking-wide">Help / Tour</span>
        </button>
        {account ? (
          <button
            onClick={() => disconnectWallet()}
            className="flex items-center gap-3 px-3 py-2.5 text-[#ffb4ab] hover:text-white hover:bg-[#32353c] transition-all rounded-lg text-sm w-full text-left"
          >
            <LogOut className="w-4 h-4" />
            <span className="font-mono text-xs tracking-wide">Disconnect Wallet</span>
          </button>
        ) : (
          <div className="flex items-center gap-3 px-3 py-2 text-[#87929a] text-sm">
            <span className="font-mono text-[10px] tracking-wide">No wallet connected</span>
          </div>
        )}
      </div>
    </aside>
  );
}
