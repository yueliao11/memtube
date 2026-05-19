'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Search, PenLine, LayoutTemplate, Gavel, Upload,
  CheckCircle, AlertTriangle, Clock, Loader2, Pause, Square,
  FileText, Image as ImageIcon, Shield, Sparkles, ChevronDown, Plus
} from 'lucide-react';
import type { ProductionRun, AgentLog } from '@/lib/supabase';

const AGENT_ICONS: Record<string, React.ReactNode> = {
  'Research Agent': <Search className="w-5 h-5" />,
  'Script Agent': <PenLine className="w-5 h-5" />,
  'Storyboard Agent': <LayoutTemplate className="w-5 h-5" />,
  'Compliance Agent': <Gavel className="w-5 h-5" />,
  'Publisher Agent': <Upload className="w-5 h-5" />,
};

function AgentStatusBadge({ status }: { status: AgentLog['status'] }) {
  if (status === 'success') return <span className="status-badge-success">Success</span>;
  if (status === 'generating') return (
    <span className="status-badge-generating flex items-center gap-1 relative">
      <span className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff] animate-pulse absolute -left-3" />
      Generating
    </span>
  );
  if (status === 'failed') return <span className="status-badge-error">Failed</span>;
  return null;
}

type Props = {
  run: ProductionRun | null;
  agentLogs: AgentLog[];
};

export default function WorkflowClient({ run, agentLogs }: Props) {
  const [scriptExpanded, setScriptExpanded] = useState(true);

  const scriptLog = agentLogs.find(l => l.agent_name === 'Script Agent');
  const storyboardLog = agentLogs.find(l => l.agent_name === 'Storyboard Agent');
  const complianceLog = agentLogs.find(l => l.agent_name === 'Compliance Agent');

  if (!run) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto flex flex-col items-center justify-center min-h-[60vh]">
        <div className="glass-card rounded-xl p-12 text-center max-w-md w-full">
          <div className="w-16 h-16 rounded-full bg-[#8ed5ff]/10 border border-[#8ed5ff]/20 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-[#8ed5ff]" />
          </div>
          <h2 className="text-xl font-bold text-[#e1e2eb] mb-2">No Active Pipeline</h2>
          <p className="text-sm text-[#bdc8d1] mb-6">No production runs are currently generating. Start a new run to see the agentic pipeline in action.</p>
          <Link
            href="/workflow/new"
            className="inline-flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-6 py-3 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            Start New Run
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#e1e2eb]">Agentic Pipeline</h2>
          <p className="text-xs text-[#87929a] font-mono mt-1">Run ID: {run.id.slice(0, 8)}...{run.id.slice(-6)}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#bdc2ff]/10 text-[#bdc2ff] border border-[#bdc2ff]/20">
            OpenAI GPT-4.1
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#8ed5ff]/10 text-[#8ed5ff] border border-[#8ed5ff]/20">
            Memory v1
          </span>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#8ed5ff] animate-pulse shadow-[0_0_6px_#8ed5ff]" />
            <span className="text-xs text-[#8ed5ff] uppercase font-mono tracking-widest">Active</span>
          </div>
        </div>
      </div>

      {/* Objective Bar */}
      <div className="glass-card-primary p-4 rounded-xl flex items-center gap-6 border-l-4 border-[#8ed5ff] mb-8">
        <div className="flex-1">
          <div className="text-[10px] text-[#bdc8d1] uppercase tracking-widest font-mono mb-1">Current Objective</div>
          <p className="text-lg font-semibold text-[#e1e2eb]">{run.objective}</p>
        </div>
        <div className="flex gap-2">
          <button className="bg-[#1d2026] p-2.5 rounded-lg text-[#8ed5ff] hover:bg-[#8ed5ff]/10 border border-white/10 transition-all" title="Pause">
            <Pause className="w-4 h-4" />
          </button>
          <button className="bg-[#1d2026] p-2.5 rounded-lg text-[#ffb4ab] hover:bg-[#ffb4ab]/10 border border-white/10 transition-all" title="Stop">
            <Square className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Agent Lifecycle */}
        <div className="col-span-12 lg:col-span-4">
          <div className="glass-card rounded-xl p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#8ed5ff]/3 rounded-full -mr-16 -mt-16 blur-3xl" />
            <h3 className="text-xs text-[#8ed5ff] font-mono uppercase tracking-widest mb-5 pb-2 border-b border-white/5">
              Agent Lifecycle
            </h3>

            <div className="space-y-0">
              {agentLogs.map((log, idx) => {
                const isActive = log.status === 'generating';
                const isPending = log.status === 'pending';
                const isLast = idx === agentLogs.length - 1;

                return (
                  <div key={log.id} className={`flex gap-3 ${isPending ? 'opacity-40' : ''}`}>
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                        isActive
                          ? 'bg-[#8ed5ff] shadow-[0_0_15px_rgba(142,213,255,0.4)]'
                          : log.status === 'success'
                          ? 'bg-[#1d2026] border border-[#8ed5ff]/40'
                          : 'bg-[#1d2026] border border-white/10'
                      }`}>
                        <span className={isActive ? 'text-[#00354a]' : log.status === 'success' ? 'text-[#8ed5ff]' : 'text-[#bdc8d1]'}>
                          {AGENT_ICONS[log.agent_name]}
                        </span>
                      </div>
                      {!isLast && <div className="agent-connector my-1" />}
                    </div>

                    <div className="flex-1 pb-4 min-w-0">
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <h4 className="text-sm font-mono font-medium text-[#e1e2eb]">{log.agent_name}</h4>
                        <AgentStatusBadge status={log.status} />
                      </div>
                      <p className="text-xs text-[#bdc8d1] italic leading-relaxed mb-2">{log.message}</p>
                      {log.blob_id && (
                        <div className="walrus-id px-2 py-1.5 rounded text-[10px] font-mono text-[#bdc8d1] flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-sm bg-[#1d2026] border border-[#8ed5ff]/30" />
                          <span className={log.status === 'generating' ? 'animate-pulse' : ''}>{log.blob_id}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-white/5">
              <Link
                href={`/run/${run.id}`}
                className="w-full flex items-center justify-center gap-2 text-xs font-mono text-[#8ed5ff] hover:text-[#e1e2eb] transition-colors"
              >
                View Full Run Details →
              </Link>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Script Output */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-white/5">
              <h3 className="text-sm font-mono text-[#8ed5ff] flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Script Output
                {scriptLog && <span className="text-[10px] text-[#87929a] ml-1">({scriptLog.status})</span>}
              </h3>
              <button
                onClick={() => setScriptExpanded(v => !v)}
                className="text-[#bdc8d1] hover:text-[#8ed5ff] transition-colors"
              >
                <ChevronDown className={`w-4 h-4 transition-transform ${scriptExpanded ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {scriptExpanded && (
              <div className="p-5 bg-[#0b0e14] font-mono text-sm text-[#bdc8d1] leading-relaxed min-h-[80px]">
                {scriptLog ? (
                  scriptLog.status === 'pending' ? (
                    <p className="text-[#87929a] italic text-xs">Waiting for Research Agent to complete...</p>
                  ) : scriptLog.status === 'generating' ? (
                    <div className="flex items-center gap-3">
                      <Loader2 className="w-4 h-4 text-[#8ed5ff] animate-spin" />
                      <span className="text-[#8ed5ff] animate-pulse text-xs">{scriptLog.message}</span>
                    </div>
                  ) : (
                    <p className="text-xs italic">{scriptLog.message}</p>
                  )
                ) : (
                  <p className="text-[#87929a] italic text-xs">Script agent not yet initialized.</p>
                )}
              </div>
            )}
          </div>

          {/* Storyboard Frames */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-white/5">
              <h3 className="text-sm font-mono text-[#8ed5ff] flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Visual Generation
                {storyboardLog && <span className="text-[10px] text-[#87929a] ml-1">({storyboardLog.status})</span>}
              </h3>
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-[#8ed5ff] rounded-full" />
                <div className="w-1.5 h-1.5 bg-[#8ed5ff] rounded-full" />
                <div className="w-1.5 h-1.5 bg-white/20 rounded-full" />
              </div>
            </div>

            <div className="p-5">
              {storyboardLog ? (
                storyboardLog.status === 'pending' ? (
                  <p className="text-[#87929a] italic text-xs font-mono text-center py-4">Pending script completion...</p>
                ) : storyboardLog.status === 'generating' ? (
                  <div className="flex items-center gap-3 py-4">
                    <Loader2 className="w-4 h-4 text-[#8ed5ff] animate-spin" />
                    <span className="text-[#8ed5ff] animate-pulse text-xs font-mono">{storyboardLog.message}</span>
                  </div>
                ) : (
                  <p className="text-xs italic text-[#bdc8d1] font-mono py-2">{storyboardLog.message}</p>
                )
              ) : (
                <p className="text-[#87929a] italic text-xs font-mono text-center py-4">Storyboard agent not yet initialized.</p>
              )}
            </div>
          </div>

          {/* Compliance Log */}
          <div className="glass-card rounded-xl overflow-hidden border-l-4 border-[#2f3aa3]">
            <div className="flex items-center gap-3 p-5 border-b border-white/5">
              <Shield className="w-4 h-4 text-[#bdc2ff]" />
              <h3 className="text-sm font-mono text-[#bdc2ff]">Compliance Filter Log</h3>
              {complianceLog && <span className="text-[10px] text-[#87929a] ml-1">({complianceLog.status})</span>}
            </div>
            <div className="p-4">
              {complianceLog ? (
                complianceLog.status === 'pending' ? (
                  <div className="flex items-start gap-3 text-xs p-3 bg-white/3 rounded-lg opacity-50">
                    <Clock className="w-4 h-4 text-[#bdc8d1] flex-shrink-0 mt-0.5" />
                    <span className="font-mono text-[#bdc8d1]">Waiting for Storyboard visual analysis...</span>
                  </div>
                ) : complianceLog.status === 'generating' ? (
                  <div className="flex items-start gap-3 text-xs p-3 bg-[#8ed5ff]/5 rounded-lg border border-[#8ed5ff]/20">
                    <Loader2 className="w-4 h-4 text-[#8ed5ff] animate-spin flex-shrink-0 mt-0.5" />
                    <span className="font-mono text-[#bdc8d1] animate-pulse">{complianceLog.message}</span>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 text-xs p-3 bg-white/3 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-[#8ed5ff] flex-shrink-0 mt-0.5" />
                    <span className="font-mono text-[#bdc8d1]">{complianceLog.message}</span>
                  </div>
                )
              ) : (
                <p className="text-[#87929a] italic text-xs font-mono p-3">Compliance agent not yet initialized.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FAB */}
      <Link
        href="/workflow/new"
        className="fixed bottom-8 right-8 w-14 h-14 bg-gradient-to-tr from-[#8ed5ff] to-[#bdc2ff] text-[#00354a] rounded-full shadow-lg shadow-[#8ed5ff]/20 flex items-center justify-center hover:scale-110 active:scale-95 transition-transform z-50"
        title="New Run"
      >
        <Sparkles className="w-6 h-6" />
      </Link>
    </div>
  );
}
