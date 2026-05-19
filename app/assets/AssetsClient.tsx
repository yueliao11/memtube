'use client';

import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Upload, Copy, Image as ImageIcon, Film, FileText, Type, Database,
  Cloud, Search, Filter, Loader2, CheckCircle
} from 'lucide-react';
import type { Asset, VerifiableAsset } from '@/lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import { fakeWalrusBlobId } from '@/lib/sui';

function formatBytes(bytes: number) {
  if (bytes === 0) return '—';
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB';
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(0) + ' MB';
  return (bytes / 1e3).toFixed(0) + ' KB';
}

const ASSET_ICON: Record<string, React.ReactNode> = {
  image: <ImageIcon className="w-6 h-6 text-[#8ed5ff]" />,
  video: <Film className="w-6 h-6 text-[#8ed5ff]" />,
  document: <FileText className="w-6 h-6 text-[#8ed5ff]" />,
  font: <Type className="w-6 h-6 text-[#8ed5ff]" />,
  dataset: <Database className="w-6 h-6 text-[#bdc2ff]" />,
  csv: <FileText className="w-6 h-6 text-[#bdc2ff]" />,
};

type Props = {
  assets: Asset[];
  verifiableAssets: VerifiableAsset[];
  channelId: string | null;
};

export default function AssetsClient({ assets: initialAssets, verifiableAssets: initialVerifiable, channelId }: Props) {
  const [assets, setAssets] = useState(initialAssets);
  const [verifiable, setVerifiable] = useState(initialVerifiable);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [search, setSearch] = useState('');
  const [assetType, setAssetType] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCopy = (blobId: string) => {
    navigator.clipboard.writeText(blobId);
    setCopiedId(blobId);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !channelId) return;
    setUploading(true);

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const typeMap: Record<string, string> = {
      svg: 'image', png: 'image', jpg: 'image', jpeg: 'image', webp: 'image',
      mp4: 'video', mov: 'video', webm: 'video',
      pdf: 'document', txt: 'document',
      woff: 'font', woff2: 'font', ttf: 'font',
    };
    const type = typeMap[ext] ?? 'file';
    const blobId = fakeWalrusBlobId(ext.toUpperCase().slice(0, 3) || 'FIL');

    const { data } = await supabase.from('assets').insert({
      channel_id: channelId,
      name: file.name,
      type,
      blob_id: blobId,
      size_bytes: file.size,
    }).select().maybeSingle();

    if (data) setAssets(prev => [data as Asset, ...prev]);
    setUploading(false);
    setUploadSuccess(true);
    setTimeout(() => setUploadSuccess(false), 2000);
    if (fileRef.current) fileRef.current.value = '';
  };

  const filteredAssets = assets.filter(a => {
    const matchSearch = a.name.toLowerCase().includes(search.toLowerCase());
    const matchType = assetType ? a.type === assetType : true;
    return matchSearch && matchType;
  });

  return (
    <div className="p-8 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#e1e2eb] mb-1">Asset Library</h1>
          <p className="text-[#bdc8d1] text-sm">All channel assets stored and referenced by the production pipeline.</p>
        </div>
        <div className="flex gap-3">
          <input ref={fileRef} type="file" className="hidden" onChange={handleUpload} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading || !channelId}
            title={!channelId ? 'Create a channel first' : undefined}
            className="flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-5 py-2.5 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-60"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : uploadSuccess ? <CheckCircle className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'Uploading...' : uploadSuccess ? 'Uploaded!' : 'Upload Asset'}
          </button>
        </div>
      </div>

      {!channelId && (
        <div className="glass-card rounded-xl p-8 text-center mb-6">
          <p className="text-sm text-[#bdc8d1] mb-4">No channels found. Create a channel first to manage assets.</p>
          <a href="/channel/new" className="inline-flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-5 py-2.5 rounded-lg font-bold text-sm hover:brightness-110 transition-all">
            Create Channel
          </a>
        </div>
      )}

      <div className="grid grid-cols-12 gap-6">
        {/* Asset Library */}
        <div className="col-span-12 lg:col-span-8">
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="p-4 border-b border-white/5 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#87929a]" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search assets..."
                  className="w-full bg-[#0b0e14] border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-[#e1e2eb] placeholder-[#87929a] font-mono focus:outline-none focus:border-[#8ed5ff]/50 transition-colors"
                />
              </div>
              <select
                value={assetType}
                onChange={e => setAssetType(e.target.value)}
                className="bg-[#0b0e14] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#bdc8d1] font-mono focus:outline-none focus:border-[#8ed5ff]/50 transition-colors"
              >
                <option value="">All Types</option>
                <option value="image">Image</option>
                <option value="video">Video</option>
                <option value="document">Document</option>
                <option value="font">Font</option>
              </select>
            </div>

            {filteredAssets.length === 0 ? (
              <div className="p-12 text-center text-[#bdc8d1] text-sm">
                <Upload className="w-10 h-10 mx-auto mb-3 text-[#87929a]" />
                No assets found. Upload your first asset to get started.
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {filteredAssets.map((asset) => (
                  <div key={asset.id} className="p-4 flex items-center gap-4 hover:bg-white/3 transition-colors group">
                    <div className="w-10 h-10 rounded-lg bg-[#1d2026] flex items-center justify-center flex-shrink-0 border border-white/10">
                      {ASSET_ICON[asset.type] ?? <FileText className="w-6 h-6 text-[#bdc8d1]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-mono font-medium text-[#e1e2eb] truncate">{asset.name}</div>
                      <div className="text-xs font-mono text-[#87929a] truncate mt-0.5">{asset.blob_id}</div>
                    </div>
                    <div className="text-right hidden sm:block flex-shrink-0">
                      <div className="text-xs font-mono text-[#bdc8d1]">{formatBytes(asset.size_bytes)}</div>
                      <div className="text-xs text-[#87929a]">{formatDistanceToNow(new Date(asset.created_at), { addSuffix: true })}</div>
                    </div>
                    <span className="text-[10px] bg-[#1d2026] text-[#bdc8d1] px-2 py-0.5 rounded border border-white/10 font-mono capitalize flex-shrink-0">
                      {asset.type}
                    </span>
                    <button
                      onClick={() => handleCopy(asset.blob_id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-[#bdc8d1] hover:text-[#8ed5ff] flex-shrink-0"
                    >
                      {copiedId === asset.blob_id ? <CheckCircle className="w-4 h-4 text-[#8ed5ff]" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Verifiable Assets */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <div className="glass-card rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <Cloud className="w-5 h-5 text-[#8ed5ff]" />
              <h2 className="text-base font-bold text-[#e1e2eb]">Verifiable Assets</h2>
            </div>
            <p className="text-xs text-[#bdc8d1] mb-4">Immutable blobs on Walrus decentralized storage.</p>

            {verifiable.length === 0 ? (
              <p className="text-xs text-[#87929a] font-mono text-center py-4">No verifiable assets yet. Assets are created when production runs are published.</p>
            ) : (
              <div className="space-y-3">
                {verifiable.map((asset) => (
                  <div
                    key={asset.id}
                    className="bg-[#0b0e14] p-3 rounded-lg border border-white/10 glow-cyan cursor-pointer group"
                    onClick={() => handleCopy(asset.blob_id)}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <div className="flex items-center gap-2">
                        {ASSET_ICON[asset.asset_type] ?? <FileText className="w-4 h-4 text-[#8ed5ff]" />}
                        <span className="text-xs font-mono font-medium text-[#e1e2eb] truncate max-w-[140px]">{asset.name}</span>
                      </div>
                      <Copy className={`w-3.5 h-3.5 flex-shrink-0 transition-colors ${copiedId === asset.blob_id ? 'text-[#8ed5ff]' : 'text-[#87929a]'}`} />
                    </div>
                    <code className="text-[10px] font-mono text-[#8ed5ff] block truncate">
                      BLOB_ID: {asset.blob_id}
                    </code>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="glass-card rounded-xl p-5">
            <h3 className="text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-4">Storage Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[#bdc8d1]">Total Assets</span>
                <span className="font-mono font-bold text-[#e1e2eb]">{assets.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#bdc8d1]">Verifiable Blobs</span>
                <span className="font-mono font-bold text-[#e1e2eb]">{verifiable.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#bdc8d1]">Total Size</span>
                <span className="font-mono font-bold text-[#e1e2eb]">{formatBytes(assets.reduce((s, a) => s + a.size_bytes, 0))}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
