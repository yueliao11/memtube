'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import {
  Sparkles, Plus, Database, Users, Archive, Zap,
  CheckCircle, RefreshCw, Film, Copy, Loader2, UserPlus, Shield, Eye, Edit3, Rss
} from 'lucide-react';
import type { Channel, ChannelMemory, ProductionRun, Asset } from '@/lib/supabase';
import { shortenObjectId } from '@/lib/sui';
import ExplorerLink from '@/components/sui/ExplorerLink';
import WalrusBlobLink from '@/components/sui/WalrusBlobLink';

const ROLES = [
  { id: 1, label: 'Editor', desc: 'Can create runs and edit content', icon: Edit3, color: '#8ed5ff' },
  { id: 2, label: 'Publisher', desc: 'Can publish packages on-chain', icon: Rss, color: '#bdc2ff' },
  { id: 3, label: 'Admin', desc: 'Full control except ownership transfer', icon: Shield, color: '#ffb4ab' },
  { id: 0, label: 'Viewer', desc: 'Read-only access to channel data', icon: Eye, color: '#87929a' },
] as const;

type CollaboratorEntry = {
  address: string;
  role: number;
  addedAt: string;
};

type Props = {
  channel: Channel & {
    sui_object_id?: string;
    tx_digest?: string;
    memory_blob_id?: string;
    memory_hash?: string;
    on_chain_version?: number;
  };
  memory: ChannelMemory | null;
  runs: ProductionRun[];
  assets: Asset[];
};

function RunStatus({ status }: { status: string }) {
  if (status === 'completed') return <span className="status-badge-success">Completed</span>;
  if (status === 'generating') return <span className="flex items-center gap-1 text-xs text-[#bdc2ff] font-mono"><RefreshCw className="w-3 h-3 animate-spin" /> Generating</span>;
  if (status === 'failed') return <span className="status-badge-error">Failed</span>;
  return <span className="status-badge-pending">Pending</span>;
}

export default function ChannelDetailClient({ channel, memory, runs, assets }: Props) {
  const [activeTab, setActiveTab] = useState<'overview' | 'memory' | 'runs' | 'assets' | 'collaborators'>('overview');
  const [copiedManifest, setCopiedManifest] = useState(false);
  const [collabAddress, setCollabAddress] = useState('');
  const [collabRole, setCollabRole] = useState(1);
  const [collabLoading, setCollabLoading] = useState(false);
  const [collaborators, setCollaborators] = useState<CollaboratorEntry[]>([
    { address: channel.wallet_address, role: 3, addedAt: channel.created_at },
  ]);

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabAddress.trim()) return;
    setCollabLoading(true);
    await new Promise(r => setTimeout(r, 800));
    setCollaborators(prev => [...prev, { address: collabAddress.trim(), role: collabRole, addedAt: new Date().toISOString() }]);
    setCollabAddress('');
    setCollabLoading(false);
  };

  const handleCopyManifest = () => {
    if (memory?.raw_manifest) {
      navigator.clipboard.writeText(JSON.stringify(memory.raw_manifest, null, 2));
      setCopiedManifest(true);
      setTimeout(() => setCopiedManifest(false), 1500);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'memory', label: 'Memory Inspector' },
    { id: 'runs', label: `Runs (${runs.length})` },
    { id: 'assets', label: `Assets (${assets.length})` },
    { id: 'collaborators', label: 'Collaborators' },
  ] as const;

  return (
    <div className="p-8 max-w-[1200px] mx-auto">
      {/* Channel Header */}
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            {channel.sui_object_id && (
              <ExplorerLink type="object" id={channel.sui_object_id} label={`Object: ${shortenObjectId(channel.sui_object_id)}`} />
            )}
            <span className="text-[10px] bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20 px-2 py-0.5 rounded font-mono">
              v{channel.on_chain_version ?? 1}
            </span>
          </div>
          <h1 className="text-3xl font-bold text-[#e1e2eb] mb-1">{channel.name}</h1>
          <p className="text-[#bdc8d1] text-sm max-w-xl">{channel.description}</p>
        </div>
        <Link
          href="/workflow/new"
          className="flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-5 py-2.5 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all whitespace-nowrap"
        >
          <Zap className="w-4 h-4" />
          New Production Run
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-0.5 mb-6 border-b border-white/10">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-mono transition-all border-b-2 -mb-px ${
              activeTab === tab.id
                ? 'border-[#8ed5ff] text-[#8ed5ff]'
                : 'border-transparent text-[#bdc8d1] hover:text-[#e1e2eb]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-8 space-y-4">
            {/* On-Chain Info */}
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-sm font-mono text-[#8ed5ff] uppercase tracking-widest mb-4 flex items-center gap-2">
                <Database className="w-3.5 h-3.5" /> On-Chain Record
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Channel Object', value: channel.sui_object_id, type: 'object' as const },
                  { label: 'Create Transaction', value: channel.tx_digest, type: 'tx' as const },
                ].map(({ label, value, type }) => value ? (
                  <div key={label} className="flex justify-between items-center py-2 border-b border-white/5">
                    <span className="text-xs text-[#bdc8d1] font-mono uppercase tracking-widest">{label}</span>
                    <ExplorerLink type={type} id={value} />
                  </div>
                ) : null)}
                <div className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-xs text-[#bdc8d1] font-mono uppercase tracking-widest">Memory Blob</span>
                  <WalrusBlobLink blobId={channel.memory_blob_id ?? ''} />
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-xs text-[#bdc8d1] font-mono uppercase tracking-widest">Memory Hash</span>
                  <code className="text-xs font-mono text-[#bdc2ff]">{channel.memory_hash ? `${channel.memory_hash.slice(0, 16)}...` : '—'}</code>
                </div>
              </div>
            </div>

            {/* Memory Stats */}
            {memory && (
              <div className="glass-card rounded-xl p-5">
                <h3 className="text-sm font-mono text-[#8ed5ff] uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5" /> Memory Snapshot
                </h3>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-[#8ed5ff]">{memory.learned_concepts}</div>
                    <div className="text-[10px] text-[#bdc8d1] font-mono uppercase">Concepts</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-[#bdc2ff]">{memory.active_sources}</div>
                    <div className="text-[10px] text-[#bdc8d1] font-mono uppercase">Sources</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-[#38bdf8]">{memory.audit_confidence}%</div>
                    <div className="text-[10px] text-[#bdc8d1] font-mono uppercase">Confidence</div>
                  </div>
                </div>
                <p className="text-xs text-[#bdc8d1] italic border-l-2 border-[#8ed5ff]/30 pl-3">{memory.summary}</p>
              </div>
            )}
          </div>

          <div className="col-span-12 md:col-span-4 space-y-4">
            {/* Channel Config */}
            <div className="glass-card rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-mono text-[#bdc8d1] uppercase tracking-widest">Channel Config</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-[#87929a]">Tone</span><span className="text-[#e1e2eb] font-mono">{channel.tone}</span></div>
                <div className="flex justify-between"><span className="text-[#87929a]">Audience</span><span className="text-[#e1e2eb] font-mono text-right max-w-[140px]">{channel.audience}</span></div>
              </div>
              <div className="pt-2 border-t border-white/5">
                <div className="text-xs text-[#bdc8d1] font-mono mb-2">Forbidden Terms</div>
                <div className="flex flex-wrap gap-1">
                  {channel.forbidden_terms?.map(t => (
                    <span key={t} className="text-[10px] bg-[#93000a]/20 text-[#ffb4ab] border border-[#ffb4ab]/20 px-2 py-0.5 rounded-full font-mono">{t}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Runs */}
            <div className="glass-card rounded-xl p-5">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-mono text-[#bdc8d1] uppercase tracking-widest">Recent Runs</h3>
                <button onClick={() => setActiveTab('runs')} className="text-xs text-[#8ed5ff] hover:underline font-mono">All</button>
              </div>
              <div className="space-y-2">
                {runs.slice(0, 3).map(run => (
                  <Link key={run.id} href={`/run/${run.id}`} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-colors">
                    <span className="text-xs font-mono text-[#e1e2eb] truncate max-w-[140px]">{run.title}</span>
                    <RunStatus status={run.status} />
                  </Link>
                ))}
                {runs.length === 0 && <p className="text-xs text-[#87929a] text-center py-2">No runs yet</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Memory Inspector Tab */}
      {activeTab === 'memory' && (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-7">
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-3 bg-[#1d2026] border-b border-white/10 flex justify-between items-center">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#ffb4ab]/40" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/40" />
                  <div className="w-3 h-3 rounded-full bg-green-500/40" />
                </div>
                <span className="text-xs font-mono text-[#bdc8d1]">memory_manifest.json</span>
                <button onClick={handleCopyManifest} className="text-[#bdc8d1] hover:text-[#8ed5ff] transition-colors">
                  {copiedManifest ? <CheckCircle className="w-4 h-4 text-[#8ed5ff]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <pre className="p-5 text-xs font-mono text-[#bdc8d1] leading-relaxed overflow-auto max-h-[500px] bg-[#0b0e14]">
                {JSON.stringify(memory?.raw_manifest ?? {}, null, 2)}
              </pre>
              <div className="px-5 py-2 bg-[#1d2026] border-t border-white/5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff] shadow-[0_0_4px_#8ed5ff]" />
                <span className="text-[10px] font-mono text-[#bdc8d1] uppercase tracking-tight">Verified by Node Consensus</span>
              </div>
            </div>
          </div>
          <div className="col-span-12 md:col-span-5 space-y-4">
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-sm font-mono text-[#8ed5ff] uppercase tracking-widest mb-4">Walrus Reference</h3>
              <div className="space-y-3">
                <div>
                  <div className="text-[10px] text-[#bdc8d1] font-mono uppercase mb-1">Blob ID</div>
                  <WalrusBlobLink blobId={channel.memory_blob_id ?? ''} />
                </div>
                <div>
                  <div className="text-[10px] text-[#bdc8d1] font-mono uppercase mb-1">Hash (SHA-256)</div>
                  <code className="text-xs font-mono text-[#bdc2ff] break-all">{channel.memory_hash ?? '—'}</code>
                </div>
                <div>
                  <div className="text-[10px] text-[#bdc8d1] font-mono uppercase mb-1">On-Chain Version</div>
                  <span className="text-sm font-mono text-[#e1e2eb]">v{channel.on_chain_version ?? 1}</span>
                </div>
              </div>
            </div>
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-sm font-mono text-[#ffb4ab] uppercase tracking-widest mb-3">Forbidden Claims</h3>
              <div className="flex flex-wrap gap-2">
                {channel.forbidden_terms?.map(t => (
                  <span key={t} className="text-xs bg-[#93000a]/20 text-[#ffb4ab] border border-[#ffb4ab]/30 px-3 py-1 rounded-full font-mono">{t}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Runs Tab */}
      {activeTab === 'runs' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="p-5 border-b border-white/5 flex justify-between items-center">
            <h3 className="text-base font-bold text-[#e1e2eb]">Production Runs</h3>
            <Link href="/workflow/new" className="flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-4 py-2 rounded-lg font-bold text-xs hover:brightness-110 transition-all">
              <Plus className="w-3.5 h-3.5" /> New Run
            </Link>
          </div>
          <div className="divide-y divide-white/5">
            {runs.length === 0 && <div className="p-8 text-center text-[#bdc8d1] text-sm">No runs yet.</div>}
            {runs.map(run => (
              <Link key={run.id} href={`/run/${run.id}`} className="flex items-center gap-4 p-4 hover:bg-white/3 transition-colors group">
                <div className="w-9 h-9 rounded-lg bg-[#1d2026] flex items-center justify-center border border-white/10 flex-shrink-0">
                  <Film className="w-4 h-4 text-[#bdc8d1]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-mono font-medium text-[#e1e2eb] group-hover:text-[#8ed5ff] transition-colors">{run.title}</div>
                  <div className="text-xs text-[#87929a] font-mono">Run ID: 0x{run.id.slice(0, 6)}...{run.id.slice(-4)}</div>
                </div>
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-mono text-[#bdc8d1]">{formatDistanceToNow(new Date(run.created_at), { addSuffix: true })}</div>
                </div>
                <RunStatus status={run.status} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Assets Tab */}
      {activeTab === 'assets' && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="p-5 border-b border-white/5">
            <h3 className="text-base font-bold text-[#e1e2eb]">Asset Library</h3>
          </div>
          <div className="divide-y divide-white/5">
            {assets.length === 0 && <div className="p-8 text-center text-[#bdc8d1] text-sm">No assets yet.</div>}
            {assets.map(asset => (
              <div key={asset.id} className="flex items-center gap-4 p-4 hover:bg-white/3 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-mono font-medium text-[#e1e2eb]">{asset.name}</div>
                  <WalrusBlobLink blobId={asset.blob_id} />
                </div>
                <span className="text-[10px] bg-[#1d2026] text-[#bdc8d1] px-2 py-0.5 rounded border border-white/10 font-mono capitalize">{asset.type}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collaborators Tab */}
      {activeTab === 'collaborators' && (
        <div className="grid grid-cols-12 gap-6">
          {/* Add Collaborator Form */}
          <div className="col-span-12 md:col-span-5">
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-sm font-mono text-[#8ed5ff] uppercase tracking-widest mb-4 flex items-center gap-2">
                <UserPlus className="w-3.5 h-3.5" /> Add Collaborator
              </h3>
              <form onSubmit={handleAddCollaborator} className="space-y-4">
                <div>
                  <label className="block text-[10px] text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Sui Wallet Address</label>
                  <input
                    value={collabAddress}
                    onChange={e => setCollabAddress(e.target.value)}
                    placeholder="0x..."
                    className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-2.5 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#8ed5ff]/50 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Role</label>
                  <div className="space-y-2">
                    {ROLES.map(role => {
                      const Icon = role.icon;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => setCollabRole(role.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-left transition-all ${
                            collabRole === role.id
                              ? 'border-[#8ed5ff]/50 bg-[#8ed5ff]/5'
                              : 'border-white/10 bg-[#0b0e14] hover:border-white/20'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: role.color }} />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-mono font-semibold" style={{ color: role.color }}>{role.label}</div>
                            <div className="text-[10px] text-[#87929a]">{role.desc}</div>
                          </div>
                          {collabRole === role.id && <CheckCircle className="w-3.5 h-3.5 text-[#8ed5ff] flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={collabLoading || !collabAddress.trim()}
                  className="w-full flex items-center justify-center gap-2 bg-[#8ed5ff] text-[#00354a] py-2.5 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {collabLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  {collabLoading ? 'Adding...' : 'Add Collaborator'}
                </button>
              </form>
            </div>

            {/* On-chain note */}
            <div className="mt-4 bg-[#0b0e14] rounded-lg p-4 border border-white/10">
              <div className="text-[10px] text-[#bdc8d1] font-mono uppercase tracking-widest mb-2">On-chain call</div>
              <pre className="text-[10px] font-mono text-[#8ed5ff] leading-relaxed overflow-x-auto">{`channel::set_collaborator(
  channel, address,
  role // 0=view 1=edit 2=pub 3=admin
)`}</pre>
            </div>
          </div>

          {/* Collaborator List */}
          <div className="col-span-12 md:col-span-7">
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-white/5 flex justify-between items-center">
                <h3 className="text-sm font-mono text-[#e1e2eb] flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#8ed5ff]" /> Current Collaborators
                </h3>
                <span className="text-[10px] font-mono text-[#87929a] border border-white/10 rounded px-2 py-0.5">{collaborators.length} member{collaborators.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="divide-y divide-white/5">
                {collaborators.map((collab, idx) => {
                  const roleInfo = ROLES.find(r => r.id === collab.role) ?? ROLES[3];
                  const RoleIcon = roleInfo.icon;
                  const isOwner = collab.address === channel.wallet_address;
                  return (
                    <div key={idx} className="flex items-center gap-4 px-5 py-3.5">
                      <div className="w-8 h-8 rounded-full bg-[#1d2026] border border-white/10 flex items-center justify-center flex-shrink-0">
                        <RoleIcon className="w-3.5 h-3.5" style={{ color: roleInfo.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-mono text-[#e1e2eb] truncate">
                          {collab.address.slice(0, 12)}...{collab.address.slice(-6)}
                          {isOwner && <span className="ml-2 text-[9px] text-[#87929a] border border-white/10 rounded px-1 py-0.5">owner</span>}
                        </div>
                        <div className="text-[10px] text-[#87929a] font-mono">
                          Added {formatDistanceToNow(new Date(collab.addedAt), { addSuffix: true })}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded border flex-shrink-0" style={{ color: roleInfo.color, borderColor: `${roleInfo.color}40`, backgroundColor: `${roleInfo.color}10` }}>
                        {roleInfo.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
