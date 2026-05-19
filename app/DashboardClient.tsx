'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Zap, Sparkles, Cloud, Copy, BarChart3, Film, Brain, RefreshCw, CheckCircle, Plus, ChevronRight, Cpu, Activity, GitBranch, Database, Shield, Layers } from 'lucide-react';
import type { Channel, ChannelMemory, ProductionRun, VerifiableAsset } from '@/lib/supabase';
import { formatDistanceToNow } from 'date-fns';

function formatBytes(bytes: number) {
  if (bytes === 0) return '—';
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB';
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(0) + ' MB';
  return (bytes / 1e3).toFixed(0) + ' KB';
}

function RunStatusBadge({ status }: { status: ProductionRun['status'] }) {
  if (status === 'completed') return <span className="status-badge-success">Completed</span>;
  if (status === 'generating') return (
    <span className="flex items-center gap-1 text-xs text-[#bdc2ff] font-mono">
      <RefreshCw className="w-3 h-3 animate-spin" /> Generating
    </span>
  );
  if (status === 'failed') return <span className="status-badge-error">Failed</span>;
  return <span className="status-badge-pending">Pending</span>;
}

function RunIcon({ status }: { status: ProductionRun['status'] }) {
  if (status === 'completed') return <Film className="w-5 h-5 text-[#bdc8d1]" />;
  if (status === 'generating') return <Brain className="w-5 h-5 text-[#bdc2ff]" />;
  return <BarChart3 className="w-5 h-5 text-[#bdc8d1]" />;
}

function ChannelCard({ channel }: { channel: Channel }) {
  return (
    <Link
      href={`/channel/${channel.id}`}
      className="block bg-[#1d2026] border border-white/10 rounded-xl p-4 hover:border-[#8ed5ff]/40 hover:bg-[#272a31] transition-all group"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg bg-[#8ed5ff]/10 border border-[#8ed5ff]/20 flex items-center justify-center flex-shrink-0">
          <Cpu className="w-5 h-5 text-[#8ed5ff]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-mono font-semibold text-[#e1e2eb] truncate group-hover:text-[#8ed5ff] transition-colors">{channel.name}</h4>
            <ChevronRight className="w-4 h-4 text-[#87929a] group-hover:text-[#8ed5ff] flex-shrink-0 transition-colors" />
          </div>
          <p className="text-xs text-[#87929a] truncate mt-0.5">{channel.description}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {channel.tone && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20">
            {channel.tone}
          </span>
        )}
        {channel.audience && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#bdc8d1] border border-white/10">
            {channel.audience}
          </span>
        )}
        <span className="text-[10px] font-mono text-[#87929a] ml-auto">
          {formatDistanceToNow(new Date(channel.created_at), { addSuffix: true })}
        </span>
      </div>
    </Link>
  );
}

type Props = {
  channels: Channel[];
  primaryChannel: Channel | null;
  memory: ChannelMemory | null;
  runs: ProductionRun[];
  verifiableAssets: VerifiableAsset[];
};

export default function DashboardClient({ channels, primaryChannel, memory, runs, verifiableAssets }: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (blobId: string) => {
    navigator.clipboard.writeText(blobId);
    setCopiedId(blobId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#e1e2eb] mb-2">{primaryChannel?.name ?? 'MemTube Dashboard'}</h1>
          <p className="text-[#bdc8d1] max-w-xl text-sm leading-relaxed">
            {primaryChannel?.description ?? 'Verifiable memory workspace for AI creator agents. Persistent memory, shared context, auditable workflows — powered by Walrus + Sui.'}
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/channel/new"
            className="flex items-center gap-2 bg-[#1d2026] border border-[#8ed5ff]/30 text-[#8ed5ff] px-5 py-3 rounded-lg font-bold text-sm hover:bg-[#8ed5ff]/10 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Channel
          </Link>
          <Link
            href="/workflow/new"
            className="flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-6 py-3 rounded-lg font-bold text-sm hover:shadow-[0_0_20px_rgba(142,213,255,0.4)] active:scale-95 transition-all whitespace-nowrap"
          >
            <Zap className="w-4 h-4" />
            Quick Create Run
          </Link>
        </div>
      </div>

      {/* Demo Scenario Banner */}
      <div className="mb-6 rounded-xl border border-[#8ed5ff]/20 bg-[#8ed5ff]/5 px-5 py-4 flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="w-9 h-9 rounded-lg bg-[#8ed5ff]/15 border border-[#8ed5ff]/25 flex items-center justify-center">
            <Layers className="w-4 h-4 text-[#8ed5ff]" />
          </div>
          <div>
            <div className="text-xs font-mono text-[#8ed5ff] uppercase tracking-widest">Demo Use Case</div>
            <div className="text-sm font-bold text-[#e1e2eb]">Sui DeFi Radar — DeepBook Explainer Series</div>
          </div>
        </div>
        <div className="flex-1 flex flex-wrap gap-2 text-[10px] font-mono">
          {[
            { icon: Database, label: 'Memory v2', desc: '47 concepts' },
            { icon: GitBranch, label: '3 Runs', desc: '2 completed' },
            { icon: Shield, label: '2 Patches', desc: '1 pending' },
            { icon: Brain, label: 'OpenAI GPT-4.1', desc: 'Last model' },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <Icon className="w-3 h-3 text-[#87929a]" />
              <span className="text-[#e1e2eb]">{label}</span>
              <span className="text-[#87929a]">· {desc}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Link href="/memory" className="text-[10px] font-mono px-3 py-1.5 rounded-lg border border-[#8ed5ff]/30 text-[#8ed5ff] hover:bg-[#8ed5ff]/10 transition-all whitespace-nowrap">
            Memory Diff
          </Link>
          <Link href="/workflow/new" className="text-[10px] font-mono px-3 py-1.5 rounded-lg bg-[#8ed5ff] text-[#00354a] font-bold hover:brightness-110 transition-all whitespace-nowrap">
            New Run
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Channel Memory Summary */}
        <div data-tour="dashboard-memory" className="md:col-span-8 glass-card rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#8ed5ff]/3 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <div className="flex justify-between items-start mb-6 relative">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#8ed5ff]" />
              <h2 className="text-xl font-bold text-[#e1e2eb]">Channel Memory Summary</h2>
            </div>
            {primaryChannel && (
              <Link
                href={`/channel/${primaryChannel.id}`}
                className="bg-[#32353c] text-[#bdc8d1] text-xs px-3 py-1 rounded font-mono border border-white/10 hover:border-[#8ed5ff]/30 hover:text-[#8ed5ff] transition-all"
              >
                Tone: {primaryChannel.tone ?? 'Educational'}
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 relative">
            <div>
              <div className="text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Learned Concepts</div>
              <div className="text-5xl font-bold text-[#8ed5ff] mb-1">{memory?.learned_concepts ?? 0}</div>
              <p className="text-xs text-[#bdc8d1]">Focusing on Liquidity Pools &amp; DeepBook CLOBs</p>
            </div>
            <div>
              <div className="text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Active Sources</div>
              <div className="text-5xl font-bold text-[#bdc2ff] mb-1">{memory?.active_sources ?? 0}</div>
              <p className="text-xs text-[#bdc8d1]">Real-time SUI Indexer &amp; Whitepapers</p>
            </div>
            <div>
              <div className="text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Audit Confidence</div>
              <div className="text-5xl font-bold text-[#38bdf8] mb-1">{memory?.audit_confidence ?? 0}%</div>
              <p className="text-xs text-[#bdc8d1]">Verified by AI Oracle consensus</p>
            </div>
            <div>
              <div className="text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Memory Version</div>
              <div className="text-5xl font-bold text-[#a8afff] mb-1">v{memory?.memory_version ?? 1}</div>
              <p className="text-xs text-[#bdc8d1]">{memory?.patch_count ?? 0} patches applied</p>
            </div>
          </div>

          {memory?.summary && (
            <div className="mt-5 bg-[#0b0e14]/50 p-4 rounded-lg border border-white/5">
              <p className="text-[#e1e2eb] text-sm italic leading-relaxed">&ldquo;{memory.summary}&rdquo;</p>
            </div>
          )}
        </div>

        {/* Protocol Health */}
        <div className="md:col-span-4 glass-card rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-xs text-[#8ed5ff] uppercase tracking-widest font-mono mb-4">Protocol Health</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-white/5">
                <span className="text-sm text-[#bdc8d1]">Sui Mainnet</span>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#8ed5ff] animate-pulse shadow-[0_0_6px_#8ed5ff]" />
                  <span className="text-sm font-mono text-[#e1e2eb]">Nominal</span>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/5">
                <span className="text-sm text-[#bdc8d1]">Walrus Storage</span>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#8ed5ff] shadow-[0_0_6px_#8ed5ff]" />
                  <span className="text-sm font-mono text-[#e1e2eb]">Connected</span>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/5">
                <span className="text-sm text-[#bdc8d1]">Memory Node</span>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#8ed5ff] animate-pulse shadow-[0_0_6px_#8ed5ff]" />
                  <span className="text-sm font-mono text-[#e1e2eb]">WAL-492</span>
                </div>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-[#bdc8d1]">Active Memory</span>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#a8afff]" />
                  <span className="text-sm font-mono text-[#e1e2eb]">v{memory?.memory_version ?? 1}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 h-24 w-full bg-[#1d2026] rounded-lg overflow-hidden relative border border-white/5">
            <img
              src="https://images.pexels.com/photos/2582937/pexels-photo-2582937.jpeg?auto=compress&cs=tinysrgb&w=400"
              alt="circuit board"
              className="w-full h-full object-cover opacity-20 grayscale"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#10131a] via-transparent to-transparent" />
          </div>
        </div>

        {/* Channels List */}
        <div data-tour="dashboard-channels" className="md:col-span-5 glass-card rounded-xl overflow-hidden">
          <div className="p-5 border-b border-white/5 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#8ed5ff]" />
              <h2 className="text-lg font-bold text-[#e1e2eb]">My Channels</h2>
            </div>
            <Link href="/channel/new" className="text-[#8ed5ff] text-xs font-mono hover:underline flex items-center gap-1">
              <Plus className="w-3 h-3" /> New
            </Link>
          </div>
          <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto">
            {channels.length === 0 ? (
              <div className="py-8 text-center">
                <Cpu className="w-10 h-10 text-[#87929a] mx-auto mb-3 opacity-50" />
                <p className="text-sm text-[#bdc8d1] mb-4">No channels yet.</p>
                <Link
                  href="/channel/new"
                  className="inline-flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-4 py-2 rounded-lg font-bold text-xs hover:shadow-[0_0_16px_rgba(142,213,255,0.4)] transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Create First Channel
                </Link>
              </div>
            ) : (
              channels.map(ch => <ChannelCard key={ch.id} channel={ch} />)
            )}
          </div>
        </div>

        {/* Production Runs */}
        <div data-tour="dashboard-runs" className="md:col-span-7 glass-card rounded-xl overflow-hidden">
          <div className="p-5 border-b border-white/5 flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#e1e2eb]">Production Runs</h2>
            <Link href="/workflow" className="text-[#8ed5ff] text-xs font-mono hover:underline">View All</Link>
          </div>
          <div className="divide-y divide-white/5">
            {runs.length === 0 && (
              <div className="p-6 text-center text-[#bdc8d1] text-sm">No runs yet. Create your first production run.</div>
            )}
            {runs.map((run) => (
              <Link key={run.id} href={`/run/${run.id}`} className="p-4 flex items-center justify-between hover:bg-white/3 transition-colors block">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#1d2026] flex items-center justify-center border border-white/10 flex-shrink-0">
                    <RunIcon status={run.status} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-mono font-medium text-[#e1e2eb] truncate">{run.title}</div>
                    <div className="text-xs text-[#bdc8d1] font-mono">Run ID: 0x{run.id.slice(0, 6)}...{run.id.slice(-4)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0 ml-3">
                  <div className="text-right hidden sm:block">
                    <div className="text-xs font-mono text-[#bdc8d1]">
                      {run.status === 'generating' ? 'Active Now' : formatDistanceToNow(new Date(run.created_at), { addSuffix: true })}
                    </div>
                    <div className="text-xs text-[#87929a]">{formatBytes(run.size_bytes)}</div>
                  </div>
                  <RunStatusBadge status={run.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Verifiable Assets */}
        <div data-tour="assets-section" className="md:col-span-12 glass-card rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[#8ed5ff]" />
              <h2 className="text-lg font-bold text-[#e1e2eb]">Verifiable Assets</h2>
            </div>
            <Link href="/assets" className="text-[#8ed5ff] text-xs font-mono hover:underline">View All</Link>
          </div>
          <p className="text-xs text-[#bdc8d1] mb-4">Immutable blobs stored on Walrus decentralized storage network.</p>

          {verifiableAssets.length === 0 ? (
            <p className="text-sm text-[#87929a] text-center py-6">No assets yet. Assets are created when production runs complete.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {verifiableAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-[#0b0e14] p-3 rounded-lg border border-white/10 hover:border-[#8ed5ff]/30 cursor-pointer group transition-all"
                  onClick={() => handleCopy(asset.blob_id)}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-mono font-medium text-[#e1e2eb] truncate pr-1">{asset.name}</span>
                    <Copy className={`w-3 h-3 flex-shrink-0 transition-colors ${copiedId === asset.blob_id ? 'text-[#8ed5ff]' : 'text-[#87929a] group-hover:text-[#bdc8d1]'}`} />
                  </div>
                  <code className="text-[9px] font-mono text-[#8ed5ff] block truncate">
                    {asset.blob_id.slice(0, 16)}...
                  </code>
                  <div className="mt-2 text-[9px] font-mono text-[#87929a] uppercase tracking-wider">{asset.asset_type}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
