import { supabase } from '@/lib/supabase';
import type { ProductionRun, AgentLog, WorkflowCheckpoint } from '@/lib/supabase';
import RunDetailClient from './RunDetailClient';
import { notFound } from 'next/navigation';

export const revalidate = 0;

export default async function RunDetailPage({ params }: { params: { id: string } }) {
  const [runRes, logsRes, packagesRes, checkpointsRes] = await Promise.all([
    supabase.from('production_runs').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('agent_logs').select('*').eq('run_id', params.id).order('sort_order'),
    supabase.from('content_packages').select('*').eq('run_id', params.id).maybeSingle(),
    supabase.from('workflow_checkpoints').select('*').eq('run_id', params.id).order('created_at'),
  ]);

  if (!runRes.data) return notFound();

  return (
    <RunDetailClient
      run={runRes.data as ProductionRun}
      agentLogs={(logsRes.data ?? []) as AgentLog[]}
      contentPackage={packagesRes.data}
      checkpoints={(checkpointsRes.data ?? []) as WorkflowCheckpoint[]}
    />
  );
}
