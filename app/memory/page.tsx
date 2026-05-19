import { supabase } from '@/lib/supabase';
import type { Channel, ChannelMemory, Asset, MemoryPatch } from '@/lib/supabase';
import MemoryClient from './MemoryClient';

const CHANNEL_ID = '11111111-1111-1111-1111-111111111111';

export const revalidate = 0;

export default async function MemoryPage() {
  const [channelRes, memoryRes, assetsRes, patchesRes] = await Promise.all([
    supabase.from('channels').select('*').eq('id', CHANNEL_ID).maybeSingle(),
    supabase.from('channel_memories').select('*').eq('channel_id', CHANNEL_ID).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('assets').select('*').eq('channel_id', CHANNEL_ID).order('created_at', { ascending: false }),
    supabase.from('memory_patches').select('*').eq('channel_id', CHANNEL_ID).order('created_at', { ascending: false }),
  ]);

  return (
    <MemoryClient
      channel={channelRes.data as Channel | null}
      memory={memoryRes.data as ChannelMemory | null}
      assets={(assetsRes.data ?? []) as Asset[]}
      patches={(patchesRes.data ?? []) as MemoryPatch[]}
    />
  );
}
