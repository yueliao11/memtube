import { supabase } from '@/lib/supabase';
import type { ProductionRun, AgentLog } from '@/lib/supabase';
import WorkflowClient from './WorkflowClient';

export const revalidate = 0;

export default async function WorkflowPage() {
  const runRes = await supabase
    .from('production_runs')
    .select('*')
    .eq('status', 'generating')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const activeRun = runRes.data as ProductionRun | null;

  const logsRes = activeRun
    ? await supabase
        .from('agent_logs')
        .select('*')
        .eq('run_id', activeRun.id)
        .order('sort_order')
    : { data: [] };

  return (
    <WorkflowClient
      run={activeRun}
      agentLogs={(logsRes.data ?? []) as AgentLog[]}
    />
  );
}
