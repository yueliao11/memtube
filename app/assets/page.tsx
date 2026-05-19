import { supabase } from '@/lib/supabase';
import type { Asset, VerifiableAsset, Channel } from '@/lib/supabase';
import AssetsClient from './AssetsClient';

export const revalidate = 0;

export default async function AssetsPage() {
  const channelRes = await supabase
    .from('channels')
    .select('id')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const channelId = (channelRes.data as Channel | null)?.id ?? null;

  if (!channelId) {
    return (
      <AssetsClient assets={[]} verifiableAssets={[]} channelId={null} />
    );
  }

  const [assetsRes, verifiableRes] = await Promise.all([
    supabase.from('assets').select('*').eq('channel_id', channelId).order('created_at', { ascending: false }),
    supabase.from('verifiable_assets').select('*').eq('channel_id', channelId).order('created_at', { ascending: false }),
  ]);

  return (
    <AssetsClient
      assets={(assetsRes.data ?? []) as Asset[]}
      verifiableAssets={(verifiableRes.data ?? []) as VerifiableAsset[]}
      channelId={channelId}
    />
  );
}
