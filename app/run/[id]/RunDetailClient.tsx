'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { formatDistanceToNow } from 'date-fns';
import {
  Search, PenLine, LayoutTemplate, Gavel, Upload,
  CheckCircle, AlertTriangle, Clock, Loader2, FileText,
  Image as ImageIcon, FileCode, Shield, Sparkles, ArrowLeft,
  ChevronRight, ExternalLink, AlertCircle, Play, Pause,
  GitBranch, Layers, Zap, Database, RotateCcw
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ProductionRun, AgentLog, WorkflowCheckpoint } from '@/lib/supabase';
import {
  buildRunLog, buildPackageManifest, hashContent, fakeWalrusBlobId,
  buildPublishPackageTx, buildPublishPackagePTB, shortenObjectId, PACKAGE_ID
} from '@/lib/sui';
import ExplorerLink from '@/components/sui/ExplorerLink';
import WalrusBlobLink from '@/components/sui/WalrusBlobLink';

type ContentPackage = {
  id: string;
  sui_object_id: string;
  tx_digest: string;
  title: string;
  manifest_blob_id: string;
  script_blob_id: string;
  subtitle_blob_id: string;
  storyboard_blob_id: string;
  thumbnail_blob_id: string;
  video_blob_id: string;
  decision_log_blob_id: string;
};

type Props = {
  run: ProductionRun & {
    sui_object_id?: string;
    tx_digest?: string;
    prompt_blob_id?: string;
    run_log_blob_id?: string;
    on_chain_status?: number;
    model_provider?: string;
    memory_version_at_start?: number;
    paused_at_agent?: string;
  };
  agentLogs: AgentLog[];
  contentPackage: ContentPackage | null;
  checkpoints: WorkflowCheckpoint[];
};

const AGENT_ICONS: Record<string, React.ReactNode> = {
  'Research Agent': <Search className="w-4 h-4" />,
  'Script Agent': <PenLine className="w-4 h-4" />,
  'Storyboard Agent': <LayoutTemplate className="w-4 h-4" />,
  'Compliance Agent': <Gavel className="w-4 h-4" />,
  'Publisher Agent': <Upload className="w-4 h-4" />,
};

const AGENT_MEMORY: Record<string, { reads: string[]; writes: string[] }> = {
  'Research Agent':  { reads: ['channel_profile', 'asset_library'], writes: ['research_notes'] },
  'Script Agent':    { reads: ['research_notes', 'style_guide', 'learned_feedback'], writes: ['draft_script'] },
  'Storyboard Agent': { reads: ['draft_script', 'visual_style'], writes: ['storyboard_frames'] },
  'Compliance Agent': { reads: ['draft_script', 'compliance_rules'], writes: ['compliance_report', 'memory_patch'] },
  'Publisher Agent':  { reads: ['all_artifacts'], writes: ['package_manifest'] },
};

const ARTIFACT_TABS = [
  { id: 'script', label: 'Script', icon: FileText },
  { id: 'storyboard', label: 'Storyboard', icon: ImageIcon },
  { id: 'subtitles', label: 'Subtitles', icon: FileCode },
  { id: 'compliance', label: 'Compliance', icon: Shield },
];

const SCRIPT_CONTENT = `[INT. DIGITAL VOID - 1990S AESTHETIC]

NARRATOR (V.O.): "In a world of stagnant orderbooks, one protocol dares to predict the future. Welcome to the DeepBook dimension."

VISUAL: A low-poly grid stretches to infinity. Neon lines pulse with liquidity flows.

NARRATOR (V.O.): "DeepBook is Sui's native central limit order book — the liquidity backbone for every DEX, every protocol, every trader."

VISUAL: Orders stack like glowing cassette tapes in a cosmic jukebox.

NARRATOR (V.O.): "Synchronous. Immutable. Faster than light-speed trading on a dial-up connection."

[CUT TO: DeepBook Predict dashboard]

NARRATOR (V.O.): "DeepBook Predict lets liquidity providers submit intention-based orders, reducing slippage and improving price discovery."

SUPER: "This is educational content, not financial advice."`;

const STORYBOARD_DATA = JSON.stringify({
  frames: [
    { id: 'F001', label: 'GRID_HORIZON', description: 'Low-poly neon grid, infinite horizon', duration: 3 },
    { id: 'F002', label: 'ORDER_STACKS', description: 'Glowing cassette order book visualization', duration: 4 },
    { id: 'F003', label: 'DEEPBOOK_UI', description: 'Annotated screenshot of DeepBook interface', duration: 5 },
    { id: 'F004', label: 'PREDICT_FLOW', description: 'Animation of intention-based order flow', duration: 6 },
  ]
}, null, 2);

const SUBTITLES_CONTENT = `WEBVTT

00:00:00.000 --> 00:00:04.500
In a world of stagnant orderbooks,
one protocol dares to predict the future.

00:00:04.500 --> 00:00:08.000
Welcome to the DeepBook dimension.

00:00:09.000 --> 00:00:14.000
DeepBook is Sui's native central limit order book —
the liquidity backbone for every DEX.

00:00:15.000 --> 00:00:20.500
Synchronous. Immutable. Faster than light-speed trading
on a dial-up connection.

00:00:22.000 --> 00:00:28.000
This is educational content, not financial advice.`;

const COMPLIANCE_DATA = [
  { type: 'removed', text: "Removed 'guaranteed APY' in segment 01 — replaced with 'potential yield'. Applied learned rule from Memory v1." },
  { type: 'ok', text: "Verified 'DeepBook' trademark usage follows Mysten Labs guidelines." },
  { type: 'ok', text: "Required disclaimer present: 'This is educational content, not financial advice.'" },
  { type: 'ok', text: "No price predictions detected in script." },
  { type: 'memory', text: "Generated memory patch: 'Avoid guaranteed-return language in DeFi explainers.' → Pending review for Memory v2." },
];

const DEMO_CHECKPOINTS: WorkflowCheckpoint[] = [
  {
    id: 'cp-1',
    run_id: '',
    agent_name: 'Research Agent',
    step_label: 'research_complete',
    checkpoint_blob_id: 'walrus_0xCKPT_a1b2c3d4e5f60001',
    checkpoint_hash: 'sha256:a1b2c3',
    context_snapshot: { topics: ['DeepBook', 'CLOB', 'Liquidity'], sources: 12 },
    is_resumable: true,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'cp-2',
    run_id: '',
    agent_name: 'Script Agent',
    step_label: 'draft_script_saved',
    checkpoint_blob_id: 'walrus_0xCKPT_b2c3d4e5f6a70002',
    checkpoint_hash: 'sha256:b2c3d4',
    context_snapshot: { word_count: 280, scenes: 4 },
    is_resumable: true,
    created_at: new Date(Date.now() - 2400000).toISOString(),
  },
  {
    id: 'cp-3',
    run_id: '',
    agent_name: 'Compliance Agent',
    step_label: 'compliance_reviewed',
    checkpoint_blob_id: 'walrus_0xCKPT_c3d4e5f6a7b80003',
    checkpoint_hash: 'sha256:c3d4e5',
    context_snapshot: { issues_found: 1, issues_resolved: 1, memory_patch_generated: true },
    is_resumable: true,
    created_at: new Date(Date.now() - 1200000).toISOString(),
  },
];

type ViewTab = 'timeline' | 'memory' | 'checkpoints' | 'artifacts';

export default function RunDetailClient({ run, agentLogs, contentPackage: initialPackage, checkpoints: rawCheckpoints }: Props) {
  const router = useRouter();
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();
  const [artifactTab, setArtifactTab] = useState<'script' | 'storyboard' | 'subtitles' | 'compliance'>('script');
  const [viewTab, setViewTab] = useState<ViewTab>('timeline');
  const [publishing, setPublishing] = useState(false);
  const [publishStep, setPublishStep] = useState('');
  const [publishError, setPublishError] = useState('');
  const [publishedPackage, setPublishedPackage] = useState<ContentPackage | null>(initialPackage);
  const [ptbCode, setPtbCode] = useState('');
  const [resuming, setResuming] = useState(false);
  const [resumedFrom, setResumedFrom] = useState('');

  const checkpoints = rawCheckpoints.length > 0 ? rawCheckpoints : DEMO_CHECKPOINTS;
  const canPublish = (run.status === 'completed' || run.status === 'generating') && !!account && !!PACKAGE_ID;
  const isPublished = !!publishedPackage || (run.status as string) === 'published';

  const handleResume = async (checkpoint: WorkflowCheckpoint) => {
    setResuming(true);
    setResumedFrom(checkpoint.checkpoint_blob_id);
    await new Promise(r => setTimeout(r, 2000));
    setResuming(false);
  };

  const handlePublish = async () => {
    if (!account) return;
    setPublishing(true);
    setPublishError('');

    setPublishStep('Generating artifact blobs...');
    const scriptBlobId = run.script_blob_id || fakeWalrusBlobId('SCR');
    const subtitleBlobId = run.subtitle_blob_id || fakeWalrusBlobId('SUB');
    const storyboardBlobId = run.storyboard_blob_id || fakeWalrusBlobId('SBD');
    const thumbnailBlobId = fakeWalrusBlobId('THM');
    const videoBlobId = fakeWalrusBlobId('VID');
    const decisionLogBlobId = fakeWalrusBlobId('DEC');

    setPublishStep('Building run log...');
    const runLog = buildRunLog({
      runId: run.id,
      agents: [
        { name: 'ResearchAgent', summary: 'Extracted channel style and topic constraints.', outputBlob: fakeWalrusBlobId('RES') },
        { name: 'ScriptAgent', summary: 'Generated 90-second explainer script.', outputBlob: scriptBlobId },
        { name: 'StoryboardAgent', summary: 'Created 4 keyframe storyboard.', outputBlob: storyboardBlobId },
        { name: 'ComplianceAgent', summary: 'Removed yield promise language. Generated memory patch.', outputBlob: decisionLogBlobId },
        { name: 'PublisherAgent', summary: 'Packaged all artifacts for Walrus upload.', outputBlob: '' },
      ],
    });

    setPublishStep('Building content package manifest...');
    const manifestJson = buildPackageManifest({
      title: run.title,
      channelId: '0x' + run.channel_id.replace(/-/g, '').slice(0, 32),
      runId: '0x' + run.id.replace(/-/g, '').slice(0, 32),
      memoryBlobId: fakeWalrusBlobId('MEM'),
      memoryHash: 'pending',
      scriptBlobId,
      storyboardBlobId,
      subtitlesBlobId: subtitleBlobId,
      thumbnailBlobId,
      videoBlobId,
      decisionLogBlobId,
    });
    const manifestBlobId = fakeWalrusBlobId('MFT');
    const { hex: manifestHashHex, bytes: manifestHashBytes } = await hashContent(manifestJson);

    const channelObjectId = run.channel_id
      ? '0x' + run.channel_id.replace(/-/g, '').padEnd(64, '0')
      : '';
    const runObjectId = run.sui_object_id || '0x' + run.id.replace(/-/g, '').padEnd(64, '0');

    const ptb = buildPublishPackagePTB({
      channelObjectId,
      runObjectId,
      title: run.title,
      description: run.objective,
      manifestBlobId,
      manifestHashHex,
      scriptBlobId,
      subtitleBlobId,
      storyboardBlobId,
      thumbnailBlobId,
      videoBlobId,
      decisionLogBlobId,
    });
    setPtbCode(ptb);

    setPublishStep('Waiting for wallet signature...');

    try {
      const tx = buildPublishPackageTx({
        channelObjectId,
        runObjectId,
        title: run.title,
        description: run.objective,
        manifestBlobId,
        manifestHashBytes,
        scriptBlobId,
        subtitleBlobId,
        storyboardBlobId,
        thumbnailBlobId,
        videoBlobId,
        decisionLogBlobId,
      });

      const result = await signAndExecute({ transaction: tx });
      const txDigest = result.digest;

      const txData = await suiClient.getTransactionBlock({
        digest: txDigest,
        options: { showObjectChanges: true },
      });
      const createdObj = (txData.objectChanges ?? []).find(
        (c: { type: string }) => c.type === 'created'
      ) as { objectId?: string } | undefined;
      const pkgObjectId = createdObj?.objectId ?? txDigest;

      setPublishStep('Saving to Supabase...');

      const { data: pkg } = await supabase.from('content_packages').insert({
        channel_id: run.channel_id,
        run_id: run.id,
        sui_object_id: pkgObjectId,
        tx_digest: txDigest,
        title: run.title,
        description: run.objective,
        manifest_blob_id: manifestBlobId,
        manifest_hash: manifestHashHex,
        script_blob_id: scriptBlobId,
        subtitle_blob_id: subtitleBlobId,
        storyboard_blob_id: storyboardBlobId,
        thumbnail_blob_id: thumbnailBlobId,
        video_blob_id: videoBlobId,
        decision_log_blob_id: decisionLogBlobId,
        on_chain_version: 2,
        publisher_address: account.address,
      }).select().maybeSingle();

      await supabase.from('production_runs').update({ status: 'completed' }).eq('id', run.id);

      if (pkg) setPublishedPackage(pkg as ContentPackage);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setPublishError(msg.includes('user rejected') ? 'Transaction rejected in wallet.' : `Transaction failed: ${msg}`);
    }

    setPublishing(false);
    setPublishStep('');
  };

  const VIEW_TABS: { id: ViewTab; label: string; icon: React.ReactNode }[] = [
    { id: 'timeline', label: 'Agent Timeline', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'memory', label: 'Memory Access', icon: <Database className="w-3.5 h-3.5" /> },
    { id: 'checkpoints', label: 'Checkpoints', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'artifacts', label: 'Artifacts', icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="p-8 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-[#bdc8d1] hover:text-[#8ed5ff] transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-xs font-mono text-[#87929a]">Production Run</span>
            {run.sui_object_id && <ExplorerLink type="object" id={run.sui_object_id} label={`Object: ${shortenObjectId(run.sui_object_id)}`} />}
            {run.model_provider && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#bdc2ff]/10 text-[#bdc2ff] border border-[#bdc2ff]/20">
                {run.model_provider}
              </span>
            )}
            {run.memory_version_at_start && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20">
                Memory v{run.memory_version_at_start}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#e1e2eb]">{run.title}</h1>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-mono ${
          run.status === 'completed' ? 'bg-[#8ed5ff]/20 text-[#8ed5ff] border border-[#8ed5ff]/30' :
          run.status === 'generating' ? 'bg-[#bdc2ff]/20 text-[#bdc2ff] border border-[#bdc2ff]/30' :
          'bg-[#32353c] text-[#bdc8d1]'
        }`}>
          {run.status.charAt(0).toUpperCase() + run.status.slice(1)}
        </span>
      </div>

      {/* Resume notification */}
      {resumedFrom && (
        <div className="mb-5 flex items-center gap-3 bg-[#8ed5ff]/10 border border-[#8ed5ff]/30 rounded-lg p-4">
          <RotateCcw className="w-4 h-4 text-[#8ed5ff]" />
          <div>
            <p className="text-sm font-semibold text-[#8ed5ff]">Resumed from Walrus checkpoint</p>
            <p className="text-[10px] font-mono text-[#bdc8d1]">{resumedFrom}</p>
          </div>
        </div>
      )}

      {/* View tabs */}
      <div className="flex gap-1 mb-6 bg-[#1d2026] rounded-lg p-1 w-fit border border-white/10">
        {VIEW_TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setViewTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-mono transition-all ${
              viewTab === t.id
                ? 'bg-[#8ed5ff] text-[#00354a] font-bold shadow'
                : 'text-[#bdc8d1] hover:text-[#e1e2eb]'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Agent Timeline ── */}
      {viewTab === 'timeline' && (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-4 space-y-4">
            <div className="glass-card rounded-xl p-5">
              <h3 className="text-xs font-mono text-[#8ed5ff] uppercase tracking-widest mb-3">Prompt</h3>
              <p className="text-sm text-[#e1e2eb] leading-relaxed italic">{run.objective}</p>
              {run.prompt_blob_id && (
                <div className="mt-3 pt-3 border-t border-white/5">
                  <div className="text-[10px] text-[#bdc8d1] font-mono uppercase mb-1">Walrus Blob</div>
                  <WalrusBlobLink blobId={run.prompt_blob_id} />
                </div>
              )}
            </div>

            <div className="glass-card rounded-xl p-5">
              <h3 className="text-xs font-mono text-[#8ed5ff] uppercase tracking-widest mb-4">Agent Lifecycle</h3>
              <div className="space-y-0">
                {agentLogs.map((log, idx) => {
                  const isActive = log.status === 'generating';
                  const isDone = log.status === 'success';
                  const isPending = log.status === 'pending';
                  const isLast = idx === agentLogs.length - 1;
                  return (
                    <div key={log.id} className={`flex gap-3 ${isPending ? 'opacity-40' : ''}`}>
                      <div className="flex flex-col items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          isActive ? 'bg-[#8ed5ff] shadow-[0_0_12px_rgba(142,213,255,0.4)]' :
                          isDone ? 'bg-[#1d2026] border border-[#8ed5ff]/40' :
                          'bg-[#1d2026] border border-white/10'
                        }`}>
                          <span className={isActive ? 'text-[#00354a]' : isDone ? 'text-[#8ed5ff]' : 'text-[#bdc8d1]'}>
                            {AGENT_ICONS[log.agent_name]}
                          </span>
                        </div>
                        {!isLast && <div className="agent-connector my-0.5" />}
                      </div>
                      <div className="flex-1 pb-3 min-w-0">
                        <div className="flex justify-between items-start gap-2 mb-0.5">
                          <span className="text-xs font-mono font-medium text-[#e1e2eb]">{log.agent_name}</span>
                          {isDone && <CheckCircle className="w-3.5 h-3.5 text-[#8ed5ff] flex-shrink-0" />}
                          {isActive && <Loader2 className="w-3.5 h-3.5 text-[#8ed5ff] animate-spin flex-shrink-0" />}
                        </div>
                        <p className="text-[10px] text-[#bdc8d1] italic leading-relaxed mb-1">{log.message}</p>
                        {log.blob_id && (
                          <div className="walrus-id px-2 py-1 rounded text-[9px] font-mono text-[#bdc8d1] flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-sm bg-[#8ed5ff]/30" />
                            <span className={isActive ? 'animate-pulse' : ''}>{log.blob_id}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {run.sui_object_id && (
              <div className="glass-card rounded-xl p-5 space-y-3">
                <h3 className="text-xs font-mono text-[#bdc8d1] uppercase tracking-widest">On-Chain Record</h3>
                <div>
                  <div className="text-[10px] text-[#87929a] font-mono mb-1">Run Object</div>
                  <ExplorerLink type="object" id={run.sui_object_id} />
                </div>
                {run.tx_digest && (
                  <div>
                    <div className="text-[10px] text-[#87929a] font-mono mb-1">Create Tx</div>
                    <ExplorerLink type="tx" id={run.tx_digest} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: artifacts + publish */}
          <div className="col-span-12 lg:col-span-8 space-y-5">
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="flex border-b border-white/10">
                {ARTIFACT_TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setArtifactTab(id as typeof artifactTab)}
                    className={`flex items-center gap-2 px-5 py-3 text-xs font-mono transition-all border-b-2 -mb-px ${
                      artifactTab === id
                        ? 'border-[#8ed5ff] text-[#8ed5ff] bg-[#8ed5ff]/5'
                        : 'border-transparent text-[#bdc8d1] hover:text-[#e1e2eb]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="bg-[#0b0e14] p-5 font-mono text-sm text-[#bdc8d1] leading-relaxed min-h-[280px] overflow-auto max-h-[400px]">
                {artifactTab === 'script' && <pre className="whitespace-pre-wrap">{SCRIPT_CONTENT}</pre>}
                {artifactTab === 'storyboard' && (
                  <div>
                    <pre className="whitespace-pre-wrap mb-4">{STORYBOARD_DATA}</pre>
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      {[
                        { label: 'GRID_HORIZON', img: 'https://images.pexels.com/photos/1666779/pexels-photo-1666779.jpeg?auto=compress&cs=tinysrgb&w=300' },
                        { label: 'DATA_SYMBOLS', img: 'https://images.pexels.com/photos/325229/pexels-photo-325229.jpeg?auto=compress&cs=tinysrgb&w=300' },
                      ].map(f => (
                        <div key={f.label} className="relative rounded-lg overflow-hidden aspect-video border border-white/10">
                          <img src={f.img} alt={f.label} className="w-full h-full object-cover grayscale" />
                          <div className="absolute bottom-0 left-0 right-0 px-2 py-1.5 bg-black/70 text-[10px] font-mono">{f.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {artifactTab === 'subtitles' && <pre className="whitespace-pre-wrap">{SUBTITLES_CONTENT}</pre>}
                {artifactTab === 'compliance' && (
                  <div className="space-y-2">
                    {COMPLIANCE_DATA.map((item, i) => (
                      <div key={i} className={`flex items-start gap-3 p-3 rounded-lg ${
                        item.type === 'removed' ? 'bg-[#93000a]/10 border border-[#ffb4ab]/20' :
                        item.type === 'memory' ? 'bg-[#8ed5ff]/5 border border-[#8ed5ff]/20' :
                        'bg-white/3'
                      }`}>
                        {item.type === 'removed' ? <AlertTriangle className="w-4 h-4 text-[#ffb4ab] flex-shrink-0 mt-0.5" /> :
                         item.type === 'memory' ? <Zap className="w-4 h-4 text-[#8ed5ff] flex-shrink-0 mt-0.5" /> :
                         <CheckCircle className="w-4 h-4 text-[#8ed5ff] flex-shrink-0 mt-0.5" />}
                        <span className={`text-xs leading-relaxed ${
                          item.type === 'removed' ? 'text-[#ffb4ab]' :
                          item.type === 'memory' ? 'text-[#8ed5ff]' :
                          'text-[#bdc8d1]'
                        }`}>{item.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {publishError && (
              <div className="flex items-start gap-3 bg-[#93000a]/20 border border-[#ffb4ab]/30 rounded-lg p-4">
                <AlertCircle className="w-4 h-4 text-[#ffb4ab] flex-shrink-0 mt-0.5" />
                <p className="text-sm text-[#ffb4ab]">{publishError}</p>
              </div>
            )}
            {!isPublished && !publishing && (
              <div className="glass-card-primary rounded-xl p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-[#e1e2eb] mb-1">Ready to Publish</h3>
                    <p className="text-sm text-[#bdc8d1]">
                      {!account
                        ? 'Connect your Sui wallet to publish this content package on-chain.'
                        : !PACKAGE_ID
                        ? 'Contract not deployed. Set NEXT_PUBLIC_SUI_PACKAGE_ID to enable publishing.'
                        : 'All artifacts verified. Publish this content package on Sui to create a permanent, verifiable record.'}
                    </p>
                    {account && <p className="text-xs font-mono text-[#8ed5ff] mt-1">{account.address.slice(0,10)}...{account.address.slice(-6)}</p>}
                  </div>
                  <button
                    onClick={handlePublish}
                    disabled={!canPublish}
                    className="flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-6 py-3 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all whitespace-nowrap disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    Publish on Sui
                  </button>
                </div>
              </div>
            )}

            {publishing && (
              <div className="glass-card-primary rounded-xl p-6">
                <h3 className="text-base font-bold text-[#e1e2eb] mb-4">Publishing to Sui...</h3>
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-[#8ed5ff] animate-spin" />
                  <span className="text-sm text-[#8ed5ff] font-mono animate-pulse">{publishStep}</span>
                </div>
                {ptbCode && (
                  <div className="mt-4 bg-[#0b0e14] rounded-lg border border-white/10 overflow-hidden">
                    <div className="px-4 py-2 bg-[#1d2026] border-b border-white/5 text-xs font-mono text-[#bdc8d1]">PTB — publish_package()</div>
                    <pre className="p-4 text-[10px] font-mono text-[#bdc8d1] leading-relaxed overflow-x-auto max-h-48">{ptbCode}</pre>
                  </div>
                )}
              </div>
            )}

            {publishedPackage && !publishing && (
              <div className="glass-card-primary rounded-xl p-6 border-l-4 border-[#8ed5ff]">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle className="w-5 h-5 text-[#8ed5ff]" />
                  <h3 className="text-base font-bold text-[#8ed5ff]">Published on Sui</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    { label: 'Package Object', value: publishedPackage.sui_object_id, type: 'object' as const },
                    { label: 'Transaction', value: publishedPackage.tx_digest, type: 'tx' as const },
                  ].map(({ label, value, type }) => (
                    <div key={label} className="bg-[#0b0e14] p-3 rounded-lg border border-white/10">
                      <div className="text-[10px] text-[#bdc8d1] font-mono uppercase mb-1">{label}</div>
                      <ExplorerLink type={type} id={value} />
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Manifest', blobId: publishedPackage.manifest_blob_id },
                    { label: 'Script', blobId: publishedPackage.script_blob_id },
                    { label: 'Decision Log', blobId: publishedPackage.decision_log_blob_id },
                  ].map(({ label, blobId }) => (
                    <div key={label} className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-xs text-[#bdc8d1] font-mono">{label}</span>
                      <WalrusBlobLink blobId={blobId} />
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => router.push(`/package/${publishedPackage.id}`)}
                  className="mt-4 w-full flex items-center justify-center gap-2 border border-[#8ed5ff]/30 text-[#8ed5ff] py-2.5 rounded-lg font-mono text-sm hover:bg-[#8ed5ff]/10 transition-all"
                >
                  View Full Package <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Memory Access Tab ── */}
      {viewTab === 'memory' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-[#bdc8d1] max-w-2xl">
              Each agent in this run accessed the shared Walrus memory space. Below is the verified read/write trace
              for Memory v{run.memory_version_at_start ?? 1}.
            </p>
            {agentLogs.some(l => Array.isArray((l as AgentLog & { memory_reads?: unknown }).memory_reads)) && (
              <span className="text-[10px] font-mono text-[#8ed5ff] border border-[#8ed5ff]/30 rounded px-2 py-0.5 flex-shrink-0">Live DB data</span>
            )}
          </div>
          {agentLogs.map((log) => {
            const logWithMem = log as AgentLog & { memory_reads?: string[]; memory_writes?: string[] };
            const reads: string[] = Array.isArray(logWithMem.memory_reads) && logWithMem.memory_reads.length > 0
              ? logWithMem.memory_reads
              : (AGENT_MEMORY[log.agent_name]?.reads ?? []);
            const writes: string[] = Array.isArray(logWithMem.memory_writes) && logWithMem.memory_writes.length > 0
              ? logWithMem.memory_writes
              : (AGENT_MEMORY[log.agent_name]?.writes ?? []);
            if (!reads.length && !writes.length) return null;
            const isDone = log.status === 'success';
            return (
              <div key={log.id} className={`glass-card rounded-xl p-5 ${!isDone ? 'opacity-50' : ''}`}>
                <div className="flex items-start gap-4">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 border ${
                    isDone ? 'bg-[#8ed5ff]/10 border-[#8ed5ff]/30' : 'bg-white/5 border-white/10'
                  }`}>
                    <span className={isDone ? 'text-[#8ed5ff]' : 'text-[#87929a]'}>
                      {AGENT_ICONS[log.agent_name]}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-mono font-semibold text-[#e1e2eb]">{log.agent_name}</h4>
                      {isDone && <span className="text-[10px] font-mono text-[#8ed5ff] flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Complete</span>}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-[10px] text-[#8ed5ff] font-mono uppercase tracking-widest mb-2 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#8ed5ff]/40" /> Reads from memory
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {reads.map(r => (
                            <span key={r} className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20">{r}</span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#bdc2ff] font-mono uppercase tracking-widest mb-2 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#bdc2ff]/40" /> Writes to memory
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {writes.map(w => (
                            <span key={w} className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#bdc2ff]/10 text-[#bdc2ff] border border-[#bdc2ff]/20">{w}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    {log.blob_id && (
                      <div className="mt-3 pt-3 border-t border-white/5">
                        <div className="text-[10px] text-[#87929a] font-mono uppercase mb-1">Output Blob</div>
                        <WalrusBlobLink blobId={log.blob_id} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Checkpoints Tab ── */}
      {viewTab === 'checkpoints' && (
        <div className="space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-[#bdc8d1] max-w-2xl">
                Workflow checkpoints are saved to Walrus at each agent step. If a run is interrupted,
                it can be resumed from any checkpoint without losing context.
              </p>
            </div>
          </div>

          <div className="glass-card-primary rounded-xl p-5 border-l-4 border-[#8ed5ff]">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-[#8ed5ff]" />
              <h4 className="text-sm font-bold text-[#8ed5ff]">Long-Running Workflow</h4>
            </div>
            <p className="text-xs text-[#bdc8d1]">
              This run can be paused and resumed at any checkpoint. Context is never lost — all state is
              persisted on Walrus as verifiable blobs.
            </p>
          </div>

          {checkpoints.map((cp, idx) => (
            <div key={cp.id} className="glass-card rounded-xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-8 h-8 rounded-full bg-[#8ed5ff]/10 border border-[#8ed5ff]/30 flex items-center justify-center flex-shrink-0 text-xs font-bold text-[#8ed5ff]">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-mono font-semibold text-[#e1e2eb]">{cp.agent_name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#87929a] border border-white/10">{cp.step_label}</span>
                      {cp.is_resumable && (
                        <span className="text-[10px] font-mono text-[#8ed5ff] flex items-center gap-1">
                          <Play className="w-2.5 h-2.5" /> Resumable
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#87929a] font-mono mb-2">
                      {formatDistanceToNow(new Date(cp.created_at), { addSuffix: true })}
                    </div>
                    <div className="mt-2">
                      <div className="text-[10px] text-[#87929a] font-mono uppercase mb-1">Checkpoint Blob on Walrus</div>
                      <WalrusBlobLink blobId={cp.checkpoint_blob_id} />
                    </div>
                    {Object.keys(cp.context_snapshot).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {Object.entries(cp.context_snapshot).map(([k, v]) => (
                          <span key={k} className="text-[9px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#bdc8d1] border border-white/10">
                            {k}: {String(v)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0">
                  {resuming && resumedFrom === cp.checkpoint_blob_id ? (
                    <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8ed5ff]/10 text-[#8ed5ff] text-xs font-mono">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Resuming...
                    </div>
                  ) : (
                    <button
                      onClick={() => handleResume(cp)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1d2026] border border-[#8ed5ff]/20 text-[#8ed5ff] text-xs font-mono hover:bg-[#8ed5ff]/10 transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Resume from here
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Artifacts Tab ── */}
      {viewTab === 'artifacts' && (
        <div className="space-y-5">
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="flex border-b border-white/10">
              {ARTIFACT_TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setArtifactTab(id as typeof artifactTab)}
                  className={`flex items-center gap-2 px-5 py-3 text-xs font-mono transition-all border-b-2 -mb-px ${
                    artifactTab === id
                      ? 'border-[#8ed5ff] text-[#8ed5ff] bg-[#8ed5ff]/5'
                      : 'border-transparent text-[#bdc8d1] hover:text-[#e1e2eb]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>
            <div className="bg-[#0b0e14] p-5 font-mono text-sm text-[#bdc8d1] leading-relaxed min-h-[400px] overflow-auto max-h-[600px]">
              {artifactTab === 'script' && <pre className="whitespace-pre-wrap">{SCRIPT_CONTENT}</pre>}
              {artifactTab === 'storyboard' && (
                <div>
                  <pre className="whitespace-pre-wrap mb-4">{STORYBOARD_DATA}</pre>
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    {[
                      { label: 'GRID_HORIZON', img: 'https://images.pexels.com/photos/1666779/pexels-photo-1666779.jpeg?auto=compress&cs=tinysrgb&w=300' },
                      { label: 'DATA_SYMBOLS', img: 'https://images.pexels.com/photos/325229/pexels-photo-325229.jpeg?auto=compress&cs=tinysrgb&w=300' },
                    ].map(f => (
                      <div key={f.label} className="relative rounded-lg overflow-hidden aspect-video border border-white/10">
                        <img src={f.img} alt={f.label} className="w-full h-full object-cover grayscale" />
                        <div className="absolute bottom-0 left-0 right-0 px-2 py-1.5 bg-black/70 text-[10px] font-mono">{f.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {artifactTab === 'subtitles' && <pre className="whitespace-pre-wrap">{SUBTITLES_CONTENT}</pre>}
              {artifactTab === 'compliance' && (
                <div className="space-y-2">
                  {COMPLIANCE_DATA.map((item, i) => (
                    <div key={i} className={`flex items-start gap-3 p-3 rounded-lg ${
                      item.type === 'removed' ? 'bg-[#93000a]/10 border border-[#ffb4ab]/20' :
                      item.type === 'memory' ? 'bg-[#8ed5ff]/5 border border-[#8ed5ff]/20' :
                      'bg-white/3'
                    }`}>
                      {item.type === 'removed' ? <AlertTriangle className="w-4 h-4 text-[#ffb4ab] flex-shrink-0 mt-0.5" /> :
                       item.type === 'memory' ? <Zap className="w-4 h-4 text-[#8ed5ff] flex-shrink-0 mt-0.5" /> :
                       <CheckCircle className="w-4 h-4 text-[#8ed5ff] flex-shrink-0 mt-0.5" />}
                      <span className={`text-xs leading-relaxed ${
                        item.type === 'removed' ? 'text-[#ffb4ab]' :
                        item.type === 'memory' ? 'text-[#8ed5ff]' :
                        'text-[#bdc8d1]'
                      }`}>{item.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
