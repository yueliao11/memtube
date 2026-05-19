'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { supabase } from '@/lib/supabase';
import type { Channel, ChannelMemory } from '@/lib/supabase';
import {
  Zap, ArrowLeft, Loader2, ChevronDown, Cpu, Code2, Wallet,
  Brain, Search, PenLine, LayoutTemplate, Gavel, Upload, Info
} from 'lucide-react';
import { buildCreateRunPTB, fakeWalrusBlobId, hashContent } from '@/lib/sui';

const MODEL_PROVIDERS = [
  { id: 'openai-gpt4', label: 'OpenAI GPT-4.1', desc: 'Latest reasoning model' },
  { id: 'claude-sonnet', label: 'Anthropic Claude', desc: 'Long context, strong analysis' },
  { id: 'mock-local', label: 'Mock Local Model', desc: 'Demonstrates model portability' },
];

const AGENT_MEMORY_ACCESS: Record<string, { reads: string[]; writes: string[] }> = {
  'Research Agent':    { reads: ['channel_profile', 'asset_library'], writes: ['research_notes'] },
  'Script Agent':      { reads: ['research_notes', 'style_guide', 'learned_feedback'], writes: ['draft_script'] },
  'Storyboard Agent':  { reads: ['draft_script', 'visual_style'], writes: ['storyboard_frames'] },
  'Compliance Agent':  { reads: ['draft_script', 'compliance_rules'], writes: ['compliance_report', 'memory_patch'] },
  'Publisher Agent':   { reads: ['all_artifacts'], writes: ['package_manifest'] },
};

const AGENT_CHECKPOINT_STEPS: Record<string, string> = {
  'Research Agent':   'research_complete',
  'Script Agent':     'draft_script_saved',
  'Compliance Agent': 'compliance_reviewed',
};

const AGENTS = ['Research Agent', 'Script Agent', 'Storyboard Agent', 'Compliance Agent', 'Publisher Agent'];

export default function NewProductionRun() {
  const router = useRouter();
  const account = useCurrentAccount();
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [loading, setLoading] = useState(false);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [channelOpen, setChannelOpen] = useState(false);
  const [ptbCode, setPtbCode] = useState('');
  const [showPtb, setShowPtb] = useState(false);
  const [modelProvider, setModelProvider] = useState(MODEL_PROVIDERS[0].id);
  const [modelOpen, setModelOpen] = useState(false);
  const [memories, setMemories] = useState<Record<string, ChannelMemory>>({});

  useEffect(() => {
    supabase
      .from('channels')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const chs = (data ?? []) as Channel[];
        setChannels(chs);
        if (chs.length > 0) setSelectedChannelId(chs[0].id);
      });
  }, []);

  useEffect(() => {
    if (!selectedChannelId) return;
    supabase
      .from('channel_memories')
      .select('*')
      .eq('channel_id', selectedChannelId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setMemories(prev => ({ ...prev, [selectedChannelId]: data as ChannelMemory }));
      });
  }, [selectedChannelId]);

  useEffect(() => {
    if (selectedChannelId && title) {
      const promptBlobId = fakeWalrusBlobId('PRM');
      setPtbCode(buildCreateRunPTB({
        channelObjectId: selectedChannelId,
        promptBlobId,
        promptHashHex: '0'.repeat(64),
      }));
    }
  }, [selectedChannelId, title, objective]);

  const selectedChannel = channels.find(c => c.id === selectedChannelId);
  const selectedMemory = memories[selectedChannelId];
  const selectedModel = MODEL_PROVIDERS.find(m => m.id === modelProvider) ?? MODEL_PROVIDERS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !objective.trim() || !selectedChannelId) return;
    setLoading(true);

    const promptBlobId = fakeWalrusBlobId('PRM');
    const { hex: promptHashHex } = await hashContent(objective.trim());

    const memoryVersion = selectedMemory?.memory_version ?? 1;

    const { data, error } = await supabase.from('production_runs').insert({
      channel_id: selectedChannelId,
      title: title.trim(),
      objective: objective.trim(),
      status: 'generating',
      size_bytes: 0,
      manifest_blob_id: '',
      script_blob_id: '',
      subtitle_blob_id: '',
      storyboard_blob_id: '',
      model_provider: selectedModel.label,
      memory_version_at_start: memoryVersion,
      ...(account ? { wallet_address: account.address } : {}),
    }).select().maybeSingle();

    if (data && !error) {
      const promptBlobRef = fakeWalrusBlobId('PRM');

      // Insert agent logs with memory reads/writes
      await supabase.from('agent_logs').insert([
        {
          run_id: data.id,
          agent_name: 'Research Agent',
          status: 'generating',
          message: 'Ingesting channel memory and research sources...',
          blob_id: promptBlobRef,
          sort_order: 1,
          memory_reads: AGENT_MEMORY_ACCESS['Research Agent'].reads,
          memory_writes: AGENT_MEMORY_ACCESS['Research Agent'].writes,
        },
        {
          run_id: data.id,
          agent_name: 'Script Agent',
          status: 'pending',
          message: 'Waiting for research data...',
          blob_id: '',
          sort_order: 2,
          memory_reads: AGENT_MEMORY_ACCESS['Script Agent'].reads,
          memory_writes: AGENT_MEMORY_ACCESS['Script Agent'].writes,
        },
        {
          run_id: data.id,
          agent_name: 'Storyboard Agent',
          status: 'pending',
          message: 'Pending script completion...',
          blob_id: '',
          sort_order: 3,
          memory_reads: AGENT_MEMORY_ACCESS['Storyboard Agent'].reads,
          memory_writes: AGENT_MEMORY_ACCESS['Storyboard Agent'].writes,
        },
        {
          run_id: data.id,
          agent_name: 'Compliance Agent',
          status: 'pending',
          message: 'Pending storyboard input...',
          blob_id: '',
          sort_order: 4,
          memory_reads: AGENT_MEMORY_ACCESS['Compliance Agent'].reads,
          memory_writes: AGENT_MEMORY_ACCESS['Compliance Agent'].writes,
        },
        {
          run_id: data.id,
          agent_name: 'Publisher Agent',
          status: 'pending',
          message: 'Final staging...',
          blob_id: '',
          sort_order: 5,
          memory_reads: AGENT_MEMORY_ACCESS['Publisher Agent'].reads,
          memory_writes: AGENT_MEMORY_ACCESS['Publisher Agent'].writes,
        },
      ]);

      // Write workflow checkpoints for first 3 agents
      const checkpointAgents = ['Research Agent', 'Script Agent', 'Compliance Agent'];
      await supabase.from('workflow_checkpoints').insert(
        checkpointAgents.map((agentName, idx) => ({
          run_id: data.id,
          agent_name: agentName,
          step_label: AGENT_CHECKPOINT_STEPS[agentName],
          checkpoint_blob_id: fakeWalrusBlobId('CKPT'),
          checkpoint_hash: `sha256:${Math.random().toString(16).slice(2, 10)}`,
          context_snapshot: { memory_version: memoryVersion, agent_index: idx + 1 },
          is_resumable: true,
        }))
      );

      // Create pending memory patch from Compliance Agent
      await supabase.from('memory_patches').insert({
        channel_id: selectedChannelId,
        run_id: data.id,
        author_agent: 'Compliance Agent',
        patch_blob_id: fakeWalrusBlobId('PCH'),
        patch_hash: `sha256:${Math.random().toString(16).slice(2, 10)}`,
        status: 'pending',
        learned_rules: [
          { rule: 'Avoid guaranteed-return language in DeFi explainers', source: objective.trim().slice(0, 60), confidence: 0.92 },
        ],
        summary: `Auto-generated patch from run: ${title.trim().slice(0, 60)}`,
      });

      router.push(`/run/${data.id}`);
    }
    setLoading(false);
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-[#bdc8d1] hover:text-[#8ed5ff] text-sm mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <h1 className="text-2xl font-bold text-[#e1e2eb] mb-2">New Production Run</h1>
      <p className="text-[#bdc8d1] text-sm mb-8">Launch a multi-agent workflow to create a new video content package.</p>

      <form data-tour="workflow-new" onSubmit={handleSubmit} className="glass-card rounded-xl p-6 space-y-5">
        {/* Channel Selector */}
        <div>
          <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Channel</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setChannelOpen(v => !v)}
              className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-3 text-left text-sm font-mono flex items-center justify-between focus:outline-none focus:border-[#8ed5ff]/50 hover:border-white/20 transition-colors"
            >
              {selectedChannel ? (
                <span className="flex items-center gap-2 text-[#e1e2eb]">
                  <Cpu className="w-4 h-4 text-[#8ed5ff]" />
                  {selectedChannel.name}
                </span>
              ) : (
                <span className="text-[#87929a]">
                  {channels.length === 0 ? 'No channels — create one first' : 'Select a channel...'}
                </span>
              )}
              <ChevronDown className={`w-4 h-4 text-[#87929a] transition-transform ${channelOpen ? 'rotate-180' : ''}`} />
            </button>

            {channelOpen && channels.length > 0 && (
              <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-[#1d2026] border border-white/10 rounded-lg overflow-hidden shadow-xl">
                {channels.map(ch => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => { setSelectedChannelId(ch.id); setChannelOpen(false); }}
                    className={`w-full px-4 py-3 text-left text-sm font-mono flex items-center gap-2 hover:bg-[#272a31] transition-colors ${selectedChannelId === ch.id ? 'text-[#8ed5ff]' : 'text-[#e1e2eb]'}`}
                  >
                    <Cpu className={`w-4 h-4 ${selectedChannelId === ch.id ? 'text-[#8ed5ff]' : 'text-[#87929a]'}`} />
                    <div>
                      <div>{ch.name}</div>
                      {ch.tone && <div className="text-[10px] text-[#87929a]">{ch.tone}</div>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          {channels.length === 0 && (
            <p className="mt-2 text-xs text-[#ffb4ab] font-mono">
              You need to <a href="/channel/new" className="underline">create a channel</a> first.
            </p>
          )}
        </div>

        {/* Memory Version Banner */}
        {selectedMemory && (
          <div className="flex items-center gap-3 bg-[#8ed5ff]/5 border border-[#8ed5ff]/20 rounded-lg px-4 py-3">
            <Brain className="w-4 h-4 text-[#8ed5ff] flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-mono text-[#8ed5ff] font-semibold">
                Memory v{selectedMemory.memory_version ?? 1} loaded
              </span>
              <span className="text-[10px] font-mono text-[#bdc8d1] ml-2">
                {selectedMemory.learned_concepts} concepts · {selectedMemory.patch_count ?? 0} patches applied
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#87929a] truncate max-w-[120px]">{selectedMemory.blob_id}</span>
          </div>
        )}

        {/* Model Provider Selector */}
        <div>
          <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2 flex items-center gap-1.5">
            Model Provider
            <span className="text-[9px] text-[#8ed5ff] border border-[#8ed5ff]/30 rounded px-1 py-0.5">Portable</span>
          </label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setModelOpen(v => !v)}
              className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-3 text-left text-sm font-mono flex items-center justify-between focus:outline-none focus:border-[#8ed5ff]/50 hover:border-white/20 transition-colors"
            >
              <span className="flex items-center gap-2 text-[#e1e2eb]">
                <Cpu className="w-4 h-4 text-[#bdc2ff]" />
                <span>{selectedModel.label}</span>
                <span className="text-[10px] text-[#87929a]">— {selectedModel.desc}</span>
              </span>
              <ChevronDown className={`w-4 h-4 text-[#87929a] transition-transform ${modelOpen ? 'rotate-180' : ''}`} />
            </button>
            {modelOpen && (
              <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-[#1d2026] border border-white/10 rounded-lg overflow-hidden shadow-xl">
                {MODEL_PROVIDERS.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => { setModelProvider(m.id); setModelOpen(false); }}
                    className={`w-full px-4 py-3 text-left text-sm font-mono flex items-center justify-between hover:bg-[#272a31] transition-colors ${modelProvider === m.id ? 'text-[#bdc2ff]' : 'text-[#e1e2eb]'}`}
                  >
                    <span>{m.label}</span>
                    <span className="text-[10px] text-[#87929a]">{m.desc}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="mt-1.5 text-[10px] text-[#87929a] font-mono flex items-center gap-1">
            <Info className="w-3 h-3" />
            Same Walrus memory format works across all providers — model portability is built-in.
          </p>
        </div>

        <div>
          <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Video Title</label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g., What is DeepBook Predict?"
            className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-3 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#8ed5ff]/50 transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Production Objective</label>
          <textarea
            value={objective}
            onChange={e => setObjective(e.target.value)}
            rows={4}
            placeholder="e.g., Create a 90s video explaining DeepBook Predict, include script, storyboard, subtitles, and thumbnail copy."
            className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-3 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#8ed5ff]/50 transition-colors resize-none"
          />
        </div>

        {/* Agent Pipeline Preview */}
        <div className="bg-[#1d2026] rounded-lg border border-white/5 overflow-hidden">
          <div className="text-[10px] text-[#bdc8d1] font-mono uppercase tracking-widest px-4 py-2.5 border-b border-white/5 flex items-center justify-between">
            <span>Agent Pipeline — Memory Access Preview</span>
            <span className="text-[#87929a]">↓ reads / ↑ writes</span>
          </div>
          <div className="divide-y divide-white/5">
            {AGENTS.map((agent, idx) => {
              const access = AGENT_MEMORY_ACCESS[agent];
              const hasCheckpoint = agent in AGENT_CHECKPOINT_STEPS;
              return (
                <div key={agent} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="text-[10px] font-mono text-[#87929a] w-4 flex-shrink-0">{idx + 1}</span>
                  <span className="text-xs font-mono text-[#e1e2eb] w-32 flex-shrink-0">{agent.replace(' Agent', '')}</span>
                  <div className="flex flex-wrap gap-1 flex-1 min-w-0">
                    {access.reads.map(r => (
                      <span key={r} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20">↓{r}</span>
                    ))}
                    {access.writes.map(w => (
                      <span key={w} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#bdc2ff]/10 text-[#bdc2ff] border border-[#bdc2ff]/20">↑{w}</span>
                    ))}
                  </div>
                  {hasCheckpoint && (
                    <span className="text-[9px] font-mono text-[#87929a] flex-shrink-0 flex items-center gap-1 border border-white/10 px-1.5 py-0.5 rounded">
                      checkpoint
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* PTB Preview */}
        {ptbCode && (
          <div className="bg-[#0b0e14] border border-white/5 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPtb(v => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-mono text-[#bdc8d1] hover:text-[#8ed5ff] transition-colors"
            >
              <span className="flex items-center gap-2">
                <Code2 className="w-3.5 h-3.5" />
                View PTB Code (create_run)
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPtb ? 'rotate-180' : ''}`} />
            </button>
            {showPtb && (
              <pre className="px-4 pb-4 text-[10px] font-mono text-[#8ed5ff] overflow-x-auto leading-relaxed whitespace-pre-wrap">{ptbCode}</pre>
            )}
          </div>
        )}

        {account && (
          <div className="flex items-center gap-2 bg-[#0b0e14] rounded-lg px-4 py-2.5 border border-[#8ed5ff]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff] animate-pulse" />
            <span className="text-xs font-mono text-[#8ed5ff]">Wallet: {account.address.slice(0,10)}...{account.address.slice(-6)}</span>
          </div>
        )}
        {!account && (
          <div className="flex items-center gap-2 bg-[#0b0e14] rounded-lg px-4 py-2.5 border border-white/10">
            <Wallet className="w-3.5 h-3.5 text-[#87929a]" />
            <span className="text-xs font-mono text-[#87929a]">No wallet connected — run will be saved without on-chain record</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !title.trim() || !objective.trim() || !selectedChannelId}
          className="w-full flex items-center justify-center gap-2 bg-[#8ed5ff] text-[#00354a] py-3 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
          {loading ? 'Launching Pipeline...' : 'Launch Agentic Pipeline'}
        </button>
      </form>
    </div>
  );
}
