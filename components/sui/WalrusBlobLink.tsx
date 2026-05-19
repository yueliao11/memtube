'use client';

import { useState } from 'react';
import { Copy, CheckCircle, ExternalLink } from 'lucide-react';

type Props = {
  blobId: string;
  label?: string;
  showCopy?: boolean;
  className?: string;
};

export default function WalrusBlobLink({ blobId, label, showCopy = true, className = '' }: Props) {
  const [copied, setCopied] = useState(false);

  if (!blobId) return <span className="text-[#87929a] font-mono text-xs">—</span>;

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    navigator.clipboard.writeText(blobId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const display = label ?? blobId;
  // Truncate long IDs
  const truncated = display.length > 36 ? `${display.slice(0, 18)}...${display.slice(-10)}` : display;

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <code className="text-[#8ed5ff] font-mono text-xs">{truncated}</code>
      {showCopy && (
        <button onClick={handleCopy} className="text-[#87929a] hover:text-[#8ed5ff] transition-colors flex-shrink-0">
          {copied ? <CheckCircle className="w-3 h-3 text-[#8ed5ff]" /> : <Copy className="w-3 h-3" />}
        </button>
      )}
    </span>
  );
}
