import { supabase } from '@/lib/supabase';
import PackageDetailClient from './PackageDetailClient';
import { notFound } from 'next/navigation';

export const revalidate = 0;

export default async function PackageDetailPage({ params }: { params: { id: string } }) {
  const pkgRes = await supabase
    .from('content_packages')
    .select('*, channels(name, tone), production_runs(title, objective)')
    .eq('id', params.id)
    .maybeSingle();

  if (!pkgRes.data) return notFound();

  return <PackageDetailClient pkg={pkgRes.data} />;
}
