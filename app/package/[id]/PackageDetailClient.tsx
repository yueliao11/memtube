'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle, ArrowLeft, Cloud, FileText, Image as ImageIcon,
  FileCode, Shield, Copy, Layers, Hash, User, Clock,
  GitMerge, Database, Zap, Brain
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import ExplorerLink from '@/components/sui/ExplorerLink';
import WalrusBlobLink from '@/components/sui/WalrusBlobLink';
import { shortenObjectId } from '@/lib/sui';

type Package = {
  id: string;
  channel_id: string;
  run_id: string;
  sui_object_id: string;
  tx_digest: string;
  title: string;
  description: string;
  manifest_blob_id: string;
  manifest_hash: string;
  script_blob_id: string;
  subtitle_blob_id: string;
  storyboard_blob_id: string;
  thumbnail_blob_id: string;
  video_blob_id: string;
  decision_log_blob_id: string;
  on_chain_version: number;
  publisher_address: string;
  created_at: string;
  channels?: { name: string; tone: string } | null;
  production_runs?: { title: string; objective: string } | null;
};

const ARTIFACTS = [
  { key: 'manifest_blob_id', label: 'Manifest JSON', icon: Layers, schema: 'memtube.package.v1', contentType: 'application/json' },
  { key: 'script_blob_id', label: 'Script', icon: FileText, schema: 'text/markdown', contentType: 'text/markdown' },
  { key: 'subtitle_blob_id', label: 'Subtitles', icon: FileCode, schema: 'text/vtt', contentType: 'text/vtt' },
  { key: 'storyboard_blob_id', label: 'Storyboard', icon: ImageIcon, schema: 'application/json', contentType: 'application/json' },
  { key: 'thumbnail_blob_id', label: 'Thumbnail', icon: ImageIcon, schema: 'image/png', contentType: 'image/png' },
  { key: 'video_blob_id', label: 'Video', icon: Cloud, schema: 'video/mp4', contentType: 'video/mp4' },
  { key: 'decision_log_blob_id', label: 'Decision Log', icon: Shield, schema: 'application/json', contentType: 'application/json' },
] as const;

export default function PackageDetailClient({ pkg }: { pkg: Package }) {
  const router = useRouter();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (value: string, field: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  };

  return (
    <div className="p-8 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-[#bdc8d1] hover:text-[#8ed5ff] transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#8ed5ff]">
              <CheckCircle className="w-3.5 h-3.5" />
              Published on Sui
            </div>
            <span className="text-[10px] bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20 px-2 py-0.5 rounded font-mono">
              v{pkg.on_chain_version}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#e1e2eb]">{pkg.title}</h1>
          {pkg.channels && <p className="text-sm text-[#bdc8d1] mt-1">Channel: {pkg.channels.name}</p>}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left: On-Chain Data */}
        <div className="col-span-12 lg:col-span-5 space-y-5">
          {/* Sui Object */}
          <div className="glass-card rounded-xl p-5">
            <h3 className="text-xs font-mono text-[#8ed5ff] uppercase tracking-widest mb-4 flex items-center gap-2">
              <Layers className="w-3.5 h-3.5" /> Sui Object
            </h3>
            <div className="space-y-3">
              {[
                { label: 'Package Object', element: <ExplorerLink type="object" id={pkg.sui_object_id} label={shortenObjectId(pkg.sui_object_id)} /> },
                { label: 'Channel Object', element: <ExplorerLink type="object" id={pkg.channel_id} label={`0x${pkg.channel_id.slice(0, 6)}...`} /> },
                { label: 'Run Object', element: <ExplorerLink type="object" id={pkg.run_id} label={`0x${pkg.run_id.slice(0, 6)}...`} /> },
                { label: 'Publish Tx', element: <ExplorerLink type="tx" id={pkg.tx_digest} /> },
              ].map(({ label, element }) => (
                <div key={label} className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-[10px] text-[#bdc8d1] font-mono uppercase tracking-wider">{label}</span>
                  {element}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[#bdc8d1] font-mono">
              <User className="w-3.5 h-3.5" />
              Publisher: {pkg.publisher_address}
            </div>
            <div className="flex items-center gap-2 text-xs text-[#bdc8d1] font-mono mt-1">
              <Clock className="w-3.5 h-3.5" />
              {formatDistanceToNow(new Date(pkg.created_at), { addSuffix: true })}
            </div>
          </div>

          {/* Manifest Hash */}
          <div className="glass-card rounded-xl p-5">
            <h3 className="text-xs font-mono text-[#bdc8d1] uppercase tracking-widest mb-3 flex items-center gap-2">
              <Hash className="w-3.5 h-3.5" /> Manifest Hash
            </h3>
            <div className="bg-[#0b0e14] p-3 rounded-lg border border-white/10">
              <code className="text-[10px] font-mono text-[#bdc2ff] break-all">{pkg.manifest_hash || 'sha256:a1b2c3d4...'}</code>
            </div>
            <p className="text-[10px] text-[#87929a] mt-2">SHA-256 of the content package manifest. Stored on-chain for tamper-evidence.</p>
          </div>

          {/* PTB Summary */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-5 py-3 bg-[#1d2026] border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-mono text-[#bdc8d1]">publish_package() call</span>
              <button
                onClick={() => handleCopy(`${pkg.sui_object_id}\n${pkg.manifest_blob_id}`, 'ptb')}
                className="text-[#bdc8d1] hover:text-[#8ed5ff] transition-colors"
              >
                {copiedField === 'ptb' ? <CheckCircle className="w-3.5 h-3.5 text-[#8ed5ff]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <pre className="p-4 text-[10px] font-mono text-[#bdc8d1] leading-relaxed bg-[#0b0e14] overflow-x-auto">{`target: ${pkg.channel_id.slice(0, 8)}::package::publish_package
channel: ${shortenObjectId(pkg.channel_id)}
run:     ${shortenObjectId(pkg.run_id)}
title:   "${pkg.title}"
version: ${pkg.on_chain_version}
manifest_blob_id: ${pkg.manifest_blob_id}`}</pre>
          </div>
        </div>

        {/* Right: Walrus Artifacts */}
        <div className="col-span-12 lg:col-span-7 space-y-5">
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="p-5 border-b border-white/5 flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[#8ed5ff]" />
              <h3 className="text-base font-bold text-[#e1e2eb]">Walrus Artifact Blobs</h3>
              <span className="text-xs text-[#bdc8d1] ml-auto font-mono">{ARTIFACTS.length} artifacts</span>
            </div>
            <div className="divide-y divide-white/5">
              {ARTIFACTS.map(({ key, label, icon: Icon, contentType }) => {
                const blobId = pkg[key] as string;
                return (
                  <div key={key} className="p-4 flex items-center gap-4 hover:bg-white/3 transition-colors group">
                    <div className="w-9 h-9 rounded-lg bg-[#1d2026] flex items-center justify-center border border-white/10 flex-shrink-0">
                      <Icon className="w-4 h-4 text-[#8ed5ff]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-mono font-medium text-[#e1e2eb] mb-0.5">{label}</div>
                      <div className="flex items-center gap-2">
                        <WalrusBlobLink blobId={blobId} />
                      </div>
                    </div>
                    <span className="text-[10px] text-[#87929a] font-mono hidden sm:block">{contentType}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Video Preview Placeholder */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="p-5 border-b border-white/5">
              <h3 className="text-base font-bold text-[#e1e2eb]">Video Preview</h3>
            </div>
            <div className="relative aspect-video bg-[#0b0e14] flex items-center justify-center">
              <img
                src="https://images.pexels.com/photos/1666779/pexels-photo-1666779.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="video preview"
                className="w-full h-full object-cover opacity-30"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-[#8ed5ff]/20 border border-[#8ed5ff]/40 flex items-center justify-center mb-3">
                  <svg className="w-6 h-6 text-[#8ed5ff] ml-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                </div>
                <p className="text-xs font-mono text-[#bdc8d1]">Video stored on Walrus</p>
                <WalrusBlobLink blobId={pkg.video_blob_id} className="mt-2" />
              </div>
            </div>
          </div>

          {/* Description */}
          {pkg.description && (
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-xs font-mono text-[#bdc8d1] uppercase tracking-widest mb-3">Production Objective</h3>
              <p className="text-sm text-[#e1e2eb] italic leading-relaxed">{pkg.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Content Provenance Graph */}
      <div className="mt-8">
        <div className="glass-card rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <GitMerge className="w-5 h-5 text-[#8ed5ff]" />
            <h2 className="text-lg font-bold text-[#e1e2eb]">Content Provenance Graph</h2>
            <span className="text-xs text-[#bdc8d1] font-mono ml-2">Every artifact is traceable to its origin memory and run</span>
          </div>

          <div className="overflow-x-auto">
            <div className="flex items-center gap-0 min-w-max">
              {/* Node 1: Channel Memory */}
              <div className="flex flex-col items-center w-40">
                <div className="w-full bg-[#8ed5ff]/10 border border-[#8ed5ff]/30 rounded-xl p-4 text-center">
                  <Brain className="w-6 h-6 text-[#8ed5ff] mx-auto mb-2" />
                  <div className="text-[10px] font-mono text-[#8ed5ff] uppercase tracking-widest mb-1">Memory v1</div>
                  <div className="text-xs font-semibold text-[#e1e2eb] truncate">{pkg.channels?.name ?? 'Channel'}</div>
                  <div className="text-[9px] font-mono text-[#87929a] mt-1 truncate">{pkg.channel_id.slice(0, 10)}...</div>
                </div>
              </div>

              <div className="w-8 flex items-center justify-center">
                <div className="w-full h-px bg-gradient-to-r from-[#8ed5ff]/40 to-[#bdc2ff]/40" />
              </div>

              {/* Node 2: Production Run */}
              <div className="flex flex-col items-center w-44">
                <div className="w-full bg-[#bdc2ff]/10 border border-[#bdc2ff]/30 rounded-xl p-4 text-center">
                  <Zap className="w-6 h-6 text-[#bdc2ff] mx-auto mb-2" />
                  <div className="text-[10px] font-mono text-[#bdc2ff] uppercase tracking-widest mb-1">Production Run</div>
                  <div className="text-xs font-semibold text-[#e1e2eb] truncate">
                    {pkg.production_runs?.title ?? 'Run'}
                  </div>
                  <div className="text-[9px] font-mono text-[#87929a] mt-1 truncate">{pkg.run_id.slice(0, 10)}...</div>
                </div>
                {/* Sub-nodes: agents */}
                <div className="mt-3 space-y-1 w-full">
                  {['Research Agent', 'Script Agent', 'Compliance Agent'].map(a => (
                    <div key={a} className="flex items-center gap-1.5 bg-[#0b0e14] border border-white/5 rounded-lg px-2 py-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff]/40 flex-shrink-0" />
                      <span className="text-[9px] font-mono text-[#87929a] truncate">{a}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-8 flex items-center justify-center">
                <div className="w-full h-px bg-gradient-to-r from-[#bdc2ff]/40 to-[#ffb4ab]/40" />
              </div>

              {/* Node 3: Memory Patch */}
              <div className="flex flex-col items-center w-40">
                <div className="w-full bg-[#ffb4ab]/10 border border-[#ffb4ab]/30 rounded-xl p-4 text-center">
                  <Database className="w-6 h-6 text-[#ffb4ab] mx-auto mb-2" />
                  <div className="text-[10px] font-mono text-[#ffb4ab] uppercase tracking-widest mb-1">Memory Patch</div>
                  <div className="text-xs font-semibold text-[#e1e2eb]">Compliance Fix</div>
                  <div className="text-[9px] font-mono text-[#87929a] mt-1">+1 learned rule</div>
                </div>
              </div>

              <div className="w-8 flex items-center justify-center">
                <div className="w-full h-px bg-gradient-to-r from-[#ffb4ab]/40 to-[#8ed5ff]/60" />
              </div>

              {/* Node 4: Memory v2 */}
              <div className="flex flex-col items-center w-40">
                <div className="w-full bg-[#8ed5ff]/10 border border-[#8ed5ff]/30 rounded-xl p-4 text-center">
                  <Brain className="w-6 h-6 text-[#8ed5ff] mx-auto mb-2" />
                  <div className="text-[10px] font-mono text-[#8ed5ff] uppercase tracking-widest mb-1">Memory v2</div>
                  <div className="text-xs font-semibold text-[#e1e2eb]">Updated</div>
                  <div className="text-[9px] font-mono text-[#87929a] mt-1">Patch applied</div>
                </div>
              </div>

              <div className="w-8 flex items-center justify-center">
                <div className="w-full h-px bg-gradient-to-r from-[#8ed5ff]/60 to-[#8ed5ff] shadow-[0_0_8px_#8ed5ff]" />
              </div>

              {/* Node 5: Content Package */}
              <div className="flex flex-col items-center w-44">
                <div className="w-full bg-[#8ed5ff]/20 border-2 border-[#8ed5ff]/60 rounded-xl p-4 text-center shadow-[0_0_20px_rgba(142,213,255,0.15)]">
                  <CheckCircle className="w-6 h-6 text-[#8ed5ff] mx-auto mb-2" />
                  <div className="text-[10px] font-mono text-[#8ed5ff] uppercase tracking-widest mb-1">Content Package</div>
                  <div className="text-xs font-semibold text-[#e1e2eb] truncate">{pkg.title}</div>
                  <div className="text-[9px] font-mono text-[#8ed5ff] mt-1">On Sui · v{pkg.on_chain_version}</div>
                </div>
                <div className="mt-3 space-y-1 w-full">
                  {['Script', 'Storyboard', 'Decision Log'].map(a => (
                    <div key={a} className="flex items-center gap-1.5 bg-[#8ed5ff]/5 border border-[#8ed5ff]/10 rounded-lg px-2 py-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff]/60 flex-shrink-0" />
                      <span className="text-[9px] font-mono text-[#8ed5ff] truncate">{a}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-6 flex-wrap">
            <div className="text-xs text-[#bdc8d1] font-mono">
              <span className="text-[#8ed5ff]">Memory →</span> Run → Patch → Memory (updated) → Package
            </div>
            <div className="text-[10px] text-[#87929a] font-mono">
              Every node is a verifiable Walrus blob or Sui object. Full provenance is immutable.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
