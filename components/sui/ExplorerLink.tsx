'use client';

import { ExternalLink } from 'lucide-react';
import { explorerObjectUrl, explorerTxUrl, shortenObjectId } from '@/lib/sui';

type Props = {
  type: 'object' | 'tx';
  id: string;
  label?: string;
  className?: string;
};

export default function ExplorerLink({ type, id, label, className = '' }: Props) {
  if (!id) return null;
  const url = type === 'object' ? explorerObjectUrl(id) : explorerTxUrl(id);
  const display = label ?? shortenObjectId(id);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 text-[#8ed5ff] hover:text-[#38bdf8] transition-colors font-mono text-xs ${className}`}
    >
      {display}
      <ExternalLink className="w-3 h-3 flex-shrink-0" />
    </a>
  );
}
