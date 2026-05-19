import { supabase } from '@/lib/supabase';
import type { Channel, ChannelMemory, ProductionRun, Asset } from '@/lib/supabase';
import ChannelDetailClient from './ChannelDetailClient';
import { notFound } from 'next/navigation';

export const revalidate = 0;

export default async function ChannelDetailPage({ params }: { params: { id: string } }) {
  const [channelRes, memoryRes, runsRes, assetsRes] = await Promise.all([
    supabase.from('channels').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('channel_memories').select('*').eq('channel_id', params.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('production_runs').select('*').eq('channel_id', params.id).order('created_at', { ascending: false }).limit(10),
    supabase.from('assets').select('*').eq('channel_id', params.id).order('created_at', { ascending: false }),
  ]);

  if (!channelRes.data) return notFound();

  return (
    <ChannelDetailClient
      channel={channelRes.data as Channel}
      memory={memoryRes.data as ChannelMemory | null}
      runs={(runsRes.data ?? []) as ProductionRun[]}
      assets={(assetsRes.data ?? []) as Asset[]}
    />
  );
}
