'use client';

import { useState } from 'react';
import {
  useCurrentAccount,
  useConnectWallet,
  useDisconnectWallet,
  useWallets,
} from '@mysten/dapp-kit';
import { Wallet, ChevronDown, ExternalLink, Copy, CheckCircle, LogOut, AlertCircle } from 'lucide-react';
import { explorerAddressUrl, shortenAddress } from '@/lib/sui';

export function useWallet() {
  const account = useCurrentAccount();
  const { mutate: connectWallet, isPending: connecting } = useConnectWallet();
  const { mutate: disconnectWallet } = useDisconnectWallet();
  const wallets = useWallets();

  const connect = () => {
    const wallet = wallets[0];
    if (wallet) connectWallet({ wallet });
  };

  return {
    address: account?.address ?? null,
    connecting,
    connect,
    disconnect: disconnectWallet,
    isConnected: !!account,
    wallets,
  };
}

export default function WalletConnect() {
  const account = useCurrentAccount();
  const { mutate: connectWallet, isPending: connecting } = useConnectWallet();
  const { mutate: disconnectWallet } = useDisconnectWallet();
  const wallets = useWallets();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWalletList, setShowWalletList] = useState(false);

  const address = account?.address ?? null;
  const isConnected = !!account;

  const handleCopy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const handleConnect = (walletName?: string) => {
    if (wallets.length === 0) {
      window.open('https://slush.app', '_blank');
      return;
    }
    const wallet = walletName
      ? wallets.find(w => w.name === walletName) ?? wallets[0]
      : wallets[0];
    connectWallet({ wallet });
    setShowWalletList(false);
  };

  if (!isConnected) {
    return (
      <div className="relative">
        <button
          onClick={() => wallets.length > 1 ? setShowWalletList(v => !v) : handleConnect()}
          disabled={connecting}
          className="bg-[#38bdf8] text-[#00354a] px-5 py-2 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all shadow-[0_0_15px_rgba(56,189,248,0.3)] disabled:opacity-70 flex items-center gap-2"
        >
          <Wallet className="w-4 h-4" />
          {connecting ? 'Connecting...' : 'Connect Wallet'}
        </button>

        {showWalletList && wallets.length > 1 && (
          <div className="absolute right-0 top-full mt-2 w-56 bg-[#1d2026] border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
            <div className="p-2">
              <div className="text-[10px] text-[#87929a] font-mono uppercase px-3 py-2">Select Wallet</div>
              {wallets.map(w => (
                <button
                  key={w.name}
                  onClick={() => handleConnect(w.name)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-[#e1e2eb] hover:bg-white/5 rounded-lg transition-colors"
                >
                  {w.icon && (
                    <img src={w.icon} alt={w.name} className="w-5 h-5 rounded" />
                  )}
                  <span className="font-mono">{w.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {wallets.length === 0 && (
          <div className="absolute right-0 top-full mt-2 w-64 bg-[#1d2026] border border-white/10 rounded-xl shadow-xl z-50 p-4">
            <div className="flex items-start gap-3 mb-3">
              <AlertCircle className="w-4 h-4 text-[#ffb4ab] flex-shrink-0 mt-0.5" />
              <p className="text-xs text-[#bdc8d1]">No Sui wallet detected. Install Slush or another Sui wallet to continue.</p>
            </div>
            <a
              href="https://slush.app"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-3 py-2 rounded-lg text-xs font-bold hover:brightness-110 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Install Slush Wallet
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 bg-[#1d2026] border border-[#8ed5ff]/30 px-4 py-2 rounded-lg text-sm font-mono text-[#8ed5ff] hover:border-[#8ed5ff]/60 transition-all"
      >
        <span className="w-2 h-2 rounded-full bg-[#8ed5ff] animate-pulse" />
        {shortenAddress(address!)}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-[#1d2026] border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="p-4 border-b border-white/5">
            <div className="text-xs text-[#bdc8d1] font-mono uppercase tracking-widest mb-1">Connected Wallet</div>
            <div className="text-xs font-mono text-[#e1e2eb] break-all">{address}</div>
            {account?.label && (
              <div className="text-[10px] text-[#87929a] mt-1">{account.label}</div>
            )}
          </div>
          <div className="p-2">
            <button onClick={handleCopy} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#bdc8d1] hover:bg-white/5 rounded-lg transition-colors">
              {copied ? <CheckCircle className="w-4 h-4 text-[#8ed5ff]" /> : <Copy className="w-4 h-4" />}
              Copy Address
            </button>
            <a
              href={explorerAddressUrl(address!)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#bdc8d1] hover:bg-white/5 rounded-lg transition-colors"
              onClick={() => setOpen(false)}
            >
              <ExternalLink className="w-4 h-4" />
              View on Explorer
            </a>
            <button
              onClick={() => { disconnectWallet(); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#ffb4ab] hover:bg-white/5 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Disconnect
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
