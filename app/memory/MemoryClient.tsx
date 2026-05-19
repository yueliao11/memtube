'use client';

import { useState } from 'react';
import {
  Download, History, BarChart2, Gavel, Palette, FolderOpen,
  CloudCog, Copy, Image as ImageIcon, Film, FileText, Type, BrainCircuit,
  GitMerge, CheckCircle, Clock, AlertTriangle, Search, PenLine,
  LayoutTemplate, Upload, ChevronRight, Layers, Zap, BookOpen, Shield
} from 'lucide-react';
import type { Channel, ChannelMemory, Asset, MemoryPatch } from '@/lib/supabase';
import WalrusBlobLink from '@/components/sui/WalrusBlobLink';

const ASSET_ICON: Record<string, React.ReactNode> = {
  image: <ImageIcon className="w-7 h-7 text-[#8ed5ff]" />,
  video: <Film className="w-7 h-7 text-[#8ed5ff]" />,
  document: <FileText className="w-7 h-7 text-[#8ed5ff]" />,
  font: <Type className="w-7 h-7 text-[#8ed5ff]" />,
};

const AGENT_MEMORY_ACCESS = [
  {
    agent: 'Research Agent',
    icon: Search,
    color: '#8ed5ff',
    reads: ['channel_profile', 'asset_library', 'prior_scripts'],
    writes: ['research_notes'],
  },
  {
    agent: 'Script Agent',
    icon: PenLine,
    color: '#bdc2ff',
    reads: ['research_notes', 'style_guide', 'prior_runs', 'learned_feedback'],
    writes: ['draft_script'],
  },
  {
    agent: 'Storyboard Agent',
    icon: LayoutTemplate,
    color: '#8ed5ff',
    reads: ['draft_script', 'visual_style', 'asset_library'],
    writes: ['storyboard_frames'],
  },
  {
    agent: 'Compliance Agent',
    icon: Gavel,
    color: '#ffb4ab',
    reads: ['draft_script', 'compliance_rules', 'learned_feedback'],
    writes: ['compliance_report', 'memory_patch'],
  },
  {
    agent: 'Publisher Agent',
    icon: Upload,
    color: '#8ed5ff',
    reads: ['all_artifacts', 'channel_profile'],
    writes: ['package_manifest', 'final_decision_log'],
  },
];

const MEMORY_SPACE_KEYS = [
  { key: 'channel_profile', label: 'Channel Profile', icon: BookOpen, color: '#8ed5ff', desc: 'Name, tone, audience, description' },
  { key: 'style_guide', label: 'Style Guide', icon: Palette, color: '#bdc2ff', desc: 'Visual rules, brand consistency' },
  { key: 'compliance_rules', label: 'Compliance Rules', icon: Shield, color: '#ffb4ab', desc: 'Hard-coded forbidden terms, disclaimers' },
  { key: 'prior_runs', label: 'Prior Runs', icon: History, color: '#8ed5ff', desc: 'Past production summaries' },
  { key: 'learned_feedback', label: 'Learned Feedback', icon: BrainCircuit, color: '#bdc2ff', desc: 'Patches applied from past compliance' },
  { key: 'asset_library', label: 'Asset Library', icon: FolderOpen, color: '#8ed5ff', desc: 'Reference images, fonts, templates' },
];

type Tab = 'overview' | 'agents' | 'diff' | 'manifest';

type Props = {
  channel: Channel | null;
  memory: ChannelMemory | null;
  assets: Asset[];
  patches: MemoryPatch[];
};

export default function MemoryClient({ channel, memory, assets, patches }: Props) {
  const [tab, setTab] = useState<Tab>('overview');
  const [copied, setCopied] = useState(false);

  const manifestText = JSON.stringify(memory?.raw_manifest ?? {}, null, 2);
  const handleCopy = () => {
    navigator.clipboard.writeText(manifestText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const appliedPatches = patches.filter(p => p.status === 'applied');
  const pendingPatches = patches.filter(p => p.status === 'pending');
  const memoryVersion = memory?.memory_version ?? 1;

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Memory Space', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'agents', label: 'Agent Access', icon: <GitMerge className="w-3.5 h-3.5" /> },
    { id: 'diff', label: 'Memory Diff', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'manifest', label: 'Raw Manifest', icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="px-2 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] text-[10px] font-mono uppercase tracking-widest border border-[#8ed5ff]/20">
              Memory v{memoryVersion}
            </span>
            <span className="flex items-center gap-1.5 text-[#8ed5ff] text-xs font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff] animate-pulse" />
              Live Syncing · WAL-492
            </span>
            {(memory?.patch_count ?? 0) > 0 && (
              <span className="px-2 py-0.5 rounded bg-[#bdc2ff]/10 text-[#bdc2ff] text-[10px] font-mono border border-[#bdc2ff]/20">
                {memory?.patch_count} patches applied
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#e1e2eb] mb-1">Shared Memory Space</h1>
          <p className="text-[#bdc8d1] text-sm max-w-xl">
            Persistent, verifiable memory for AI creator agents. Every agent reads from and writes to
            this shared Walrus-backed memory space across sessions.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-[#1d2026] border border-white/10 px-4 py-2 rounded-lg text-sm font-mono text-[#e1e2eb] hover:bg-[#32353c] transition-all">
            <Download className="w-4 h-4" />
            Export
          </button>
          <button className="flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-4 py-2 rounded-lg text-sm font-mono font-bold hover:brightness-110 transition-all shadow-[0_0_15px_rgba(142,213,255,0.25)]">
            <History className="w-4 h-4" />
            View History
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-[#1d2026] rounded-lg p-1 w-fit border border-white/10">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-mono transition-all ${
              tab === t.id
                ? 'bg-[#8ed5ff] text-[#00354a] font-bold shadow'
                : 'text-[#bdc8d1] hover:text-[#e1e2eb]'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Overview ─────────────────────────────────────────────────── */}
      {tab === 'overview' && (
        <div className="grid grid-cols-12 gap-6">
          {/* Memory Space Keys */}
          <div className="col-span-12 lg:col-span-8">
            <div className="glass-card rounded-xl p-6 mb-6">
              <h3 className="text-sm font-mono text-[#8ed5ff] uppercase tracking-widest mb-5 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                Memory Space Keys
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {MEMORY_SPACE_KEYS.map(({ key, label, icon: Icon, color, desc }) => (
                  <div key={key} className="bg-[#0b0e14] border border-white/10 rounded-xl p-4 hover:border-[#8ed5ff]/30 transition-all group">
                    <div className="flex items-start gap-3 mb-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                        <Icon className="w-4 h-4" style={{ color }} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-semibold text-[#e1e2eb] mb-0.5">{label}</div>
                        <div className="text-[10px] text-[#87929a] leading-relaxed">{desc}</div>
                      </div>
                    </div>
                    <div className="text-[9px] font-mono text-[#8ed5ff]/60 mt-2 truncate">
                      {key === 'channel_profile' && channel ? channel.tone : ''}
                      {key === 'compliance_rules' && channel ? `${(channel.forbidden_terms ?? []).length} rules` : ''}
                      {key === 'learned_feedback' ? `${appliedPatches.length} applied` : ''}
                      {key === 'prior_runs' ? `${memory?.patch_count ?? 0} sessions` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Learned Concepts', value: memory?.learned_concepts ?? 0, color: '#8ed5ff' },
                { label: 'Active Sources', value: memory?.active_sources ?? 0, color: '#bdc2ff' },
                { label: 'Audit Confidence', value: `${memory?.audit_confidence ?? 0}%`, color: '#38bdf8' },
              ].map(({ label, value, color }) => (
                <div key={label} className="glass-card rounded-xl p-4 text-center">
                  <div className="text-3xl font-bold mb-1" style={{ color }}>{value}</div>
                  <div className="text-[10px] text-[#bdc8d1] font-mono uppercase tracking-widest">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Walrus + Compliance Rules */}
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-5">
            {/* Walrus Storage */}
            <div className="bg-[#8ed5ff]/10 border border-[#8ed5ff]/20 rounded-xl p-5 relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex justify-between mb-2">
                  <span className="text-xs font-mono text-[#8ed5ff] uppercase tracking-widest">Walrus Node WAL-492</span>
                  <span className="text-xs font-mono text-[#8ed5ff]">82% Full</span>
                </div>
                <div className="h-2 bg-[#8ed5ff]/10 rounded-full mb-3">
                  <div className="h-full bg-[#8ed5ff] w-[82%] shadow-[0_0_12px_#8ed5ff] rounded-full" />
                </div>
                <div className="flex items-center gap-2 text-[#bdc8d1] text-xs font-mono">
                  <CloudCog className="w-3.5 h-3.5" />
                  Syncing 1.2 GB memory delta...
                </div>
                {memory?.blob_id && (
                  <div className="mt-3 pt-3 border-t border-[#8ed5ff]/20">
                    <div className="text-[10px] text-[#8ed5ff]/60 font-mono uppercase mb-1">Memory Blob</div>
                    <WalrusBlobLink blobId={memory.blob_id} />
                  </div>
                )}
              </div>
              <div className="absolute -right-4 -bottom-4 opacity-10">
                <BarChart2 className="w-28 h-28 text-[#8ed5ff]" />
              </div>
            </div>

            {/* Forbidden Terms */}
            <div className="bg-[#1d2026] rounded-xl p-5 border border-white/10">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-[#e1e2eb] flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-[#ffb4ab]" />
                  Compliance Rules
                </h3>
                <span className="text-[#ffb4ab] text-[10px] font-mono">Hard-coded</span>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {(channel?.forbidden_terms ?? []).map((term) => (
                  <span key={term} className="bg-[#93000a]/20 text-[#ffb4ab] border border-[#ffb4ab]/30 px-2.5 py-1 rounded-full text-[10px] font-mono flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab]" />
                    {term}
                  </span>
                ))}
              </div>
              {appliedPatches.length > 0 && (
                <div className="bg-[#191c22] p-3 rounded-lg border-l-2 border-[#8ed5ff] mt-2">
                  <div className="text-[10px] text-[#8ed5ff] font-mono uppercase mb-1">+ Learned Rules</div>
                  {appliedPatches.slice(0, 2).map(p => (
                    <p key={p.id} className="text-[10px] text-[#bdc8d1] font-mono italic leading-relaxed">
                      {p.learned_rules[0]?.rule ?? p.summary}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Asset Library */}
            <div className="bg-[#1d2026] rounded-xl p-5 border border-white/10">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-[#e1e2eb] flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#8ed5ff]" />
                  Asset Library
                </h3>
                <button className="text-[#8ed5ff] text-[10px] font-mono hover:underline">View All</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {assets.slice(0, 4).map((asset) => (
                  <div key={asset.id} className="p-3 bg-[#191c22] border border-white/10 rounded-lg flex flex-col items-center gap-1.5 hover:bg-[#32353c] transition-all cursor-pointer">
                    {ASSET_ICON[asset.type] ?? <FileText className="w-6 h-6 text-[#8ed5ff]" />}
                    <span className="text-[10px] font-mono text-[#bdc8d1] text-center truncate w-full">{asset.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: Agent Memory Access ───────────────────────────────────────── */}
      {tab === 'agents' && (
        <div className="space-y-4">
          <p className="text-sm text-[#bdc8d1] mb-6 max-w-2xl">
            Every agent in the production pipeline reads from and writes to the shared Walrus memory space.
            No agent operates in isolation — context flows through memory, not through direct agent-to-agent calls.
          </p>
          {AGENT_MEMORY_ACCESS.map(({ agent, icon: Icon, color, reads, writes }) => (
            <div key={agent} className="glass-card rounded-xl p-5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border"
                  style={{ background: `${color}15`, borderColor: `${color}40` }}>
                  <Icon className="w-5 h-5" style={{ color }} />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-mono font-semibold text-[#e1e2eb] mb-3">{agent}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-[10px] text-[#8ed5ff] font-mono uppercase tracking-widest mb-2 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#8ed5ff]/40" />
                        Reads from memory
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {reads.map(r => (
                          <span key={r} className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20">
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#bdc2ff] font-mono uppercase tracking-widest mb-2 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#bdc2ff]/40" />
                        Writes to memory
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {writes.map(w => (
                          <span key={w} className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#bdc2ff]/10 text-[#bdc2ff] border border-[#bdc2ff]/20">
                            {w}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Memory portability note */}
          <div className="glass-card-primary rounded-xl p-5 border-l-4 border-[#8ed5ff] mt-6">
            <h4 className="text-sm font-bold text-[#e1e2eb] mb-2">Model Portability</h4>
            <p className="text-xs text-[#bdc8d1] leading-relaxed">
              This memory space is model-agnostic. The same Walrus-backed memory is readable by any AI model provider —
              OpenAI, Claude, or local models. <strong className="text-[#8ed5ff]">Memory stays with the creator, not the model.</strong>
            </p>
          </div>
        </div>
      )}

      {/* ── Tab: Memory Diff ──────────────────────────────────────────────── */}
      {tab === 'diff' && (
        <div className="space-y-6">
          <p className="text-sm text-[#bdc8d1] max-w-2xl">
            After each production run, the Compliance Agent generates a memory patch — new rules, style preferences,
            and learned feedback stored on Walrus. This is how agents become smarter over time.
          </p>

          {/* Version timeline */}
          <div className="glass-card rounded-xl p-6">
            <h3 className="text-xs font-mono text-[#8ed5ff] uppercase tracking-widest mb-5 flex items-center gap-2">
              <GitMerge className="w-4 h-4" />
              Memory Version Timeline
            </h3>
            <div className="flex items-center gap-0 overflow-x-auto pb-2">
              {[1, 2, memoryVersion > 2 ? memoryVersion : null].filter(Boolean).map((v, i, arr) => (
                <div key={v} className="flex items-center gap-0 flex-shrink-0">
                  <div className={`flex flex-col items-center ${v === memoryVersion ? '' : ''}`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                      v === memoryVersion
                        ? 'bg-[#8ed5ff] text-[#00354a] border-[#8ed5ff] shadow-[0_0_16px_rgba(142,213,255,0.5)]'
                        : 'bg-[#1d2026] text-[#bdc8d1] border-white/20'
                    }`}>
                      v{v}
                    </div>
                    <div className="text-[9px] font-mono text-[#87929a] mt-1 text-center">
                      {v === 1 ? 'Initial' : v === memoryVersion ? 'Current' : 'After Run #' + (v! - 1)}
                    </div>
                  </div>
                  {i < arr.length - 1 && (
                    <div className="w-16 h-px bg-gradient-to-r from-white/20 to-[#8ed5ff]/40 mx-1 mt-[-12px]" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Applied patches */}
          <div>
            <h3 className="text-xs font-mono text-[#8ed5ff] uppercase tracking-widest mb-4 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Applied Patches ({appliedPatches.length})
            </h3>
            <div className="space-y-3">
              {appliedPatches.length === 0 && (
                <div className="glass-card rounded-xl p-6 text-center text-[#87929a] text-sm">No applied patches yet.</div>
              )}
              {appliedPatches.map((patch) => (
                <div key={patch.id} className="glass-card rounded-xl p-5 border-l-4 border-[#8ed5ff]">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <span className="text-[10px] font-mono text-[#8ed5ff] uppercase tracking-widest">
                        {patch.author_agent}
                      </span>
                      <p className="text-sm text-[#e1e2eb] mt-0.5">{patch.summary}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] text-[10px] font-mono border border-[#8ed5ff]/20 flex-shrink-0">
                      Applied
                    </span>
                  </div>
                  <div className="space-y-1.5 mb-3">
                    {patch.learned_rules.map((rule, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs font-mono">
                        <span className="text-[#8ed5ff] flex-shrink-0">+</span>
                        <span className="text-[#bdc8d1]">{rule.rule}</span>
                        <span className="text-[#87929a] ml-auto flex-shrink-0">{Math.round(rule.confidence * 100)}% conf.</span>
                      </div>
                    ))}
                  </div>
                  {patch.patch_blob_id && (
                    <div className="pt-3 border-t border-white/5">
                      <div className="text-[10px] text-[#87929a] font-mono uppercase mb-1">Patch Blob on Walrus</div>
                      <WalrusBlobLink blobId={patch.patch_blob_id} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Pending patches */}
          {pendingPatches.length > 0 && (
            <div>
              <h3 className="text-xs font-mono text-[#ffb4ab] uppercase tracking-widest mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Pending Review ({pendingPatches.length})
              </h3>
              <div className="space-y-3">
                {pendingPatches.map((patch) => (
                  <div key={patch.id} className="glass-card rounded-xl p-5 border-l-4 border-[#ffb4ab]/50">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <span className="text-[10px] font-mono text-[#ffb4ab] uppercase tracking-widest">
                          {patch.author_agent}
                        </span>
                        <p className="text-sm text-[#e1e2eb] mt-0.5">{patch.summary}</p>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <button className="px-3 py-1 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] text-[10px] font-mono border border-[#8ed5ff]/20 hover:bg-[#8ed5ff]/20 transition-all">
                          Apply
                        </button>
                        <button className="px-3 py-1 rounded bg-[#93000a]/20 text-[#ffb4ab] text-[10px] font-mono border border-[#ffb4ab]/20 hover:bg-[#93000a]/30 transition-all">
                          Reject
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {patch.learned_rules.map((rule, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs font-mono">
                          <span className="text-[#ffb4ab] flex-shrink-0">~</span>
                          <span className="text-[#bdc8d1]">{rule.rule}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Raw Manifest ─────────────────────────────────────────────── */}
      {tab === 'manifest' && (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-8">
            <div className="bg-[#0b0e14] rounded-xl border border-white/10 flex flex-col overflow-hidden min-h-[500px]">
              <div className="px-4 py-2.5 bg-[#1d2026] border-b border-white/10 flex justify-between items-center">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#ffb4ab]/40" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/40" />
                  <div className="w-3 h-3 rounded-full bg-green-500/40" />
                </div>
                <span className="text-[10px] font-mono text-[#bdc8d1]">walrus_memory_manifest.json</span>
                <button onClick={handleCopy} className="text-[#bdc8d1] hover:text-[#8ed5ff] transition-colors flex items-center gap-1.5 text-[10px] font-mono">
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <div className="p-4 font-mono text-xs text-[#bdc8d1] overflow-y-auto flex-1 bg-[#0b0e14] leading-relaxed">
                <pre className="whitespace-pre-wrap break-all">
                  <span className="text-[#8ed5ff]">{'{'}</span>{'\n'}
                  {'  '}<span className="text-[#bdc2ff]">"schema"</span>{': '}<span className="text-[#c8cdd6]">"memtube.memory.v{memoryVersion}"</span>,{'\n'}
                  {'  '}<span className="text-[#bdc2ff]">"node_id"</span>{': '}<span className="text-[#c8cdd6]">"WAL-492-AX"</span>,{'\n'}
                  {'  '}<span className="text-[#bdc2ff]">"memory_version"</span>{': '}<span className="text-[#8ed5ff]">{memoryVersion}</span>,{'\n'}
                  {'  '}<span className="text-[#bdc2ff]">"channel"</span>{': '}<span className="text-[#8ed5ff]">{'{'}</span>{'\n'}
                  {'    '}<span className="text-[#bdc2ff]">"name"</span>{': '}<span className="text-[#c8cdd6]">"{channel?.name ?? 'Sui DeFi Radar'}"</span>,{'\n'}
                  {'    '}<span className="text-[#bdc2ff]">"tone"</span>{': '}<span className="text-[#c8cdd6]">"{channel?.tone ?? 'Educational'}"</span>,{'\n'}
                  {'    '}<span className="text-[#bdc2ff]">"audience"</span>{': '}<span className="text-[#c8cdd6]">"{channel?.audience ?? 'Crypto natives'}"</span>{'\n'}
                  {'  '}<span className="text-[#8ed5ff]">{'}'}</span>,{'\n'}
                  {'  '}<span className="text-[#bdc2ff]">"learned_concepts"</span>{': '}<span className="text-[#8ed5ff]">{memory?.learned_concepts ?? 0}</span>,{'\n'}
                  {'  '}<span className="text-[#bdc2ff]">"patches_applied"</span>{': '}<span className="text-[#8ed5ff]">{appliedPatches.length}</span>,{'\n'}
                  {'  '}<span className="text-[#bdc2ff]">"governance"</span>{': '}<span className="text-[#8ed5ff]">{'{'}</span>{'\n'}
                  {'    '}<span className="text-[#bdc2ff]">"owner"</span>{': '}<span className="text-[#c8cdd6]">"{channel?.wallet_address?.slice(0, 10) ?? '0x1c690d'}..."</span>,{'\n'}
                  {'    '}<span className="text-[#bdc2ff]">"portable"</span>{': '}<span className="text-[#8ed5ff]">true</span>,{'\n'}
                  {'    '}<span className="text-[#bdc2ff]">"model_agnostic"</span>{': '}<span className="text-[#8ed5ff]">true</span>{'\n'}
                  {'  '}<span className="text-[#8ed5ff]">{'}'}</span>{'\n'}
                  <span className="text-[#8ed5ff]">{'}'}</span>
                </pre>
              </div>
              <div className="px-4 py-2 bg-[#1d2026] border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff] shadow-[0_0_5px_#8ed5ff]" />
                  <span className="text-[10px] font-mono text-[#bdc8d1] uppercase">Verified · Node Consensus</span>
                </div>
                <span className="text-[10px] font-mono text-[#bdc8d1]">v{memoryVersion} · immutable</span>
              </div>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-4 space-y-5">
            <div className="glass-card rounded-xl p-5">
              <h4 className="text-sm font-mono font-medium text-[#e1e2eb] mb-4 flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-[#8ed5ff]" />
                Knowledge Stats
              </h4>
              <div className="space-y-3">
                {[
                  { label: 'Learned Concepts', value: memory?.learned_concepts ?? 0 },
                  { label: 'Memory Version', value: `v${memoryVersion}` },
                  { label: 'Patches Applied', value: appliedPatches.length },
                  { label: 'Audit Confidence', value: `${memory?.audit_confidence ?? 0}%` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center py-2 border-b border-white/5">
                    <span className="text-xs text-[#bdc8d1] font-mono">{label}</span>
                    <span className="text-xs font-bold text-[#8ed5ff] font-mono">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-xl p-5">
              <h4 className="text-sm font-mono font-medium text-[#e1e2eb] mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#ffb4ab]" />
                Memory Summary
              </h4>
              {memory?.summary ? (
                <p className="text-xs text-[#bdc8d1] font-mono italic leading-relaxed">"{memory.summary}"</p>
              ) : (
                <p className="text-xs text-[#87929a] font-mono italic">No summary available.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
