import { supabase } from '@/lib/supabase';
import type { Channel, ChannelMemory, ProductionRun, VerifiableAsset } from '@/lib/supabase';
import DashboardClient from './DashboardClient';

export const revalidate = 0;

export default async function DashboardPage() {
  const [channelsRes, runsRes, assetsRes] = await Promise.all([
    supabase
      .from('channels')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('production_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('verifiable_assets')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  const channels = (channelsRes.data ?? []) as Channel[];
  const primaryChannel = channels[0] ?? null;

  // Fetch memory for primary channel
  const memoryRes = primaryChannel
    ? await supabase
        .from('channel_memories')
        .select('*')
        .eq('channel_id', primaryChannel.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  return (
    <DashboardClient
      channels={channels}
      primaryChannel={primaryChannel}
      memory={memoryRes.data as ChannelMemory | null}
      runs={(runsRes.data ?? []) as ProductionRun[]}
      verifiableAssets={(assetsRes.data ?? []) as VerifiableAsset[]}
    />
  );
}
