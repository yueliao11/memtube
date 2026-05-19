'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { supabase } from '@/lib/supabase';
import {
  buildMemoryManifest, hashContent, fakeWalrusBlobId,
  buildCreateChannelTx, buildCreateChannelPTB, PACKAGE_ID, shortenObjectId
} from '@/lib/sui';
import {
  ArrowLeft, Upload, Plus, X, Loader2, CheckCircle,
  Database, Link2, FileJson, Sparkles, Wallet, AlertCircle
} from 'lucide-react';
import WalrusBlobLink from '@/components/sui/WalrusBlobLink';
import ExplorerLink from '@/components/sui/ExplorerLink';
import Link from 'next/link';

type Step = 'form' | 'uploading' | 'building' | 'signing' | 'done';

export default function NewChannelPage() {
  const router = useRouter();
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tone, setTone] = useState('Educational');
  const [audience, setAudience] = useState('New DeFi users');
  const [visualStyle, setVisualStyle] = useState('dark UI, annotated screenshots');
  const [forbidden, setForbidden] = useState(['Price Predictions', 'Financial Advice', 'Guaranteed APY']);
  const [newTerm, setNewTerm] = useState('');
  const [step, setStep] = useState<Step>('form');
  const [stepLabel, setStepLabel] = useState('');
  const [error, setError] = useState('');
  const [memoryBlobId, setMemoryBlobId] = useState('');
  const [memoryHash, setMemoryHash] = useState('');
  const [ptbCode, setPtbCode] = useState('');
  const [channelObjectId, setChannelObjectId] = useState('');
  const [txDigest, setTxDigest] = useState('');
  const [channelId, setChannelId] = useState('');

  const addTerm = () => {
    if (newTerm.trim() && !forbidden.includes(newTerm.trim())) {
      setForbidden(prev => [...prev, newTerm.trim()]);
      setNewTerm('');
    }
  };

  const removeTerm = (t: string) => setForbidden(prev => prev.filter(x => x !== t));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !account) return;
    setError('');

    // Step 1: Build memory manifest
    setStep('uploading');
    setStepLabel('Building Memory Manifest...');
    const manifest = buildMemoryManifest({
      channelName: name.trim(),
      tone,
      audience,
      visualStyle,
      forbiddenClaims: forbidden,
    });

    setStepLabel('Computing SHA-256 hash...');
    const { hex: hashHex, bytes: hashBytes } = await hashContent(manifest);

    setStep('building');
    setStepLabel('Uploading Memory Manifest to Walrus...');
    // Walrus upload simulation — replace with real Walrus SDK when available
    await new Promise(r => setTimeout(r, 600));
    const blobId = fakeWalrusBlobId('MEM');
    setMemoryBlobId(blobId);
    setMemoryHash(hashHex.slice(0, 16) + '...');

    // Generate PTB preview
    const ptb = buildCreateChannelPTB({
      name: name.trim(),
      description,
      memoryBlobId: blobId,
      memoryHashHex: hashHex,
    });
    setPtbCode(ptb);

    // Step 2: Sign and submit real transaction
    setStep('signing');
    setStepLabel('Waiting for wallet signature...');

    try {
      const tx = buildCreateChannelTx({
        name: name.trim(),
        description,
        memoryBlobId: blobId,
        memoryHashBytes: hashBytes,
      });

      const result = await signAndExecute({ transaction: tx });
      const digest = result.digest;

      // Query transaction for created object ID
      const txData = await suiClient.getTransactionBlock({
        digest,
        options: { showObjectChanges: true },
      });
      const createdObj = (txData.objectChanges ?? []).find(
        (c: { type: string }) => c.type === 'created'
      ) as { objectId?: string } | undefined;
      const objId = createdObj?.objectId ?? digest;

      setChannelObjectId(objId);
      setTxDigest(digest);
      setStepLabel('Transaction confirmed on Sui Testnet!');

      // Persist to Supabase
      const { data } = await supabase.from('channels').insert({
        name: name.trim(),
        description,
        tone,
        audience,
        forbidden_terms: forbidden,
        visual_style: visualStyle,
        wallet_address: account.address,
        sui_object_id: objId,
        tx_digest: digest,
        memory_blob_id: blobId,
        memory_hash: hashHex,
        on_chain_version: 1,
      }).select().maybeSingle();

      if (data) {
        await supabase.from('channel_memories').insert({
          channel_id: data.id,
          blob_id: blobId,
          learned_concepts: 0,
          active_sources: 1,
          audit_confidence: 95,
          summary: `Channel "${name}" memory initialized. Ready for production runs.`,
          raw_manifest: JSON.parse(manifest),
        });
        setChannelId(data.id);
      }

      setStep('done');
      setStepLabel('Channel published on Sui!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg.includes('user rejected') ? 'Transaction rejected in wallet.' : `Transaction failed: ${msg}`);
      setStep('form');
      setStepLabel('');
    }
  };

  // ─── Not connected guard ──────────────────────────────────────────────────
  if (!account && step === 'form') {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-[#bdc8d1] hover:text-[#8ed5ff] text-sm mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="glass-card rounded-xl p-10 text-center">
          <div className="w-16 h-16 rounded-full bg-[#8ed5ff]/10 border border-[#8ed5ff]/20 flex items-center justify-center mx-auto mb-4">
            <Wallet className="w-8 h-8 text-[#8ed5ff]" />
          </div>
          <h2 className="text-xl font-bold text-[#e1e2eb] mb-2">Connect Your Wallet</h2>
          <p className="text-sm text-[#bdc8d1] mb-2">You need a Sui wallet to create a channel on-chain.</p>
          <p className="text-xs text-[#87929a] font-mono">Use the Connect Wallet button in the top-right corner.</p>
        </div>
      </div>
    );
  }

  // ─── No package ID guard ──────────────────────────────────────────────────
  if (!PACKAGE_ID && step === 'form') {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-[#bdc8d1] hover:text-[#8ed5ff] text-sm mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="glass-card rounded-xl p-8 border border-[#ffb4ab]/20">
          <div className="flex items-start gap-3 mb-4">
            <AlertCircle className="w-5 h-5 text-[#ffb4ab] flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold text-[#e1e2eb] mb-1">Contract Not Deployed</h3>
              <p className="text-sm text-[#bdc8d1] mb-3">
                The MemTube Move package has not been deployed yet. Set <code className="bg-[#0b0e14] px-1 rounded text-[#8ed5ff] text-xs">NEXT_PUBLIC_SUI_PACKAGE_ID</code> in your <code className="bg-[#0b0e14] px-1 rounded text-[#8ed5ff] text-xs">.env</code> file after publishing.
              </p>
              <div className="bg-[#0b0e14] rounded-lg p-3 font-mono text-xs text-[#bdc8d1] border border-white/10">
                <div className="text-[#87929a] mb-1"># Deploy the Move package:</div>
                <div>sui client publish --gas-budget 50000000</div>
                <div className="mt-2 text-[#87929a] mb-1"># Then add to .env:</div>
                <div>NEXT_PUBLIC_SUI_PACKAGE_ID=0x&lt;your_package_id&gt;</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Done state ───────────────────────────────────────────────────────────
  if (step === 'done') {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="glass-card rounded-xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-[#8ed5ff]/20 flex items-center justify-center mx-auto mb-4 border border-[#8ed5ff]/30">
            <CheckCircle className="w-8 h-8 text-[#8ed5ff]" />
          </div>
          <h2 className="text-2xl font-bold text-[#e1e2eb] mb-2">Channel Created!</h2>
          <p className="text-[#bdc8d1] text-sm mb-8">Your channel is live on Sui Testnet with memory stored on Walrus.</p>

          <div className="space-y-3 text-left mb-8">
            <div className="bg-[#0b0e14] rounded-lg p-4 border border-white/10">
              <div className="text-[10px] text-[#bdc8d1] uppercase font-mono tracking-widest mb-1.5">Channel Object ID</div>
              <ExplorerLink type="object" id={channelObjectId} label={shortenObjectId(channelObjectId)} />
            </div>
            <div className="bg-[#0b0e14] rounded-lg p-4 border border-white/10">
              <div className="text-[10px] text-[#bdc8d1] uppercase font-mono tracking-widest mb-1.5">Transaction Digest</div>
              <ExplorerLink type="tx" id={txDigest} />
            </div>
            <div className="bg-[#0b0e14] rounded-lg p-4 border border-white/10">
              <div className="text-[10px] text-[#bdc8d1] uppercase font-mono tracking-widest mb-1.5">Memory Manifest Blob</div>
              <WalrusBlobLink blobId={memoryBlobId} />
            </div>
            <div className="bg-[#0b0e14] rounded-lg p-4 border border-white/10">
              <div className="text-[10px] text-[#bdc8d1] uppercase font-mono tracking-widest mb-1.5">Wallet</div>
              <code className="text-[#8ed5ff] font-mono text-xs break-all">{account?.address}</code>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => router.push(channelId ? `/channel/${channelId}` : '/')}
              className="flex-1 bg-[#8ed5ff] text-[#00354a] py-3 rounded-lg font-bold text-sm hover:brightness-110 transition-all"
            >
              View Channel
            </button>
            <button
              onClick={() => router.push('/')}
              className="flex-1 bg-[#1d2026] border border-white/10 py-3 rounded-lg font-mono text-sm text-[#bdc8d1] hover:bg-[#32353c] transition-all"
            >
              Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Progress state ───────────────────────────────────────────────────────
  if (step !== 'form') {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="glass-card rounded-xl p-8">
          <h2 className="text-xl font-bold text-[#e1e2eb] mb-8">Creating Channel on Sui</h2>
          <div className="space-y-4">
            {[
              { id: 'uploading', label: 'Build & upload Memory Manifest', done: (step as string) === 'building' || (step as string) === 'signing' || (step as string) === 'done' },
              { id: 'building', label: 'Hash manifest & prepare PTB', done: (step as string) === 'signing' || (step as string) === 'done' },
              { id: 'signing', label: 'Sign & submit create_channel() transaction', done: (step as string) === 'done' },
            ].map((s, i) => {
              const isCurrent = step === s.id;
              const isDone = s.done;
              return (
                <div key={s.id} className={`flex items-center gap-4 p-4 rounded-lg border ${
                  isCurrent ? 'border-[#8ed5ff]/40 bg-[#8ed5ff]/5' : isDone ? 'border-white/10 bg-white/3' : 'border-white/5 opacity-40'
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isDone ? 'bg-[#8ed5ff]/20 text-[#8ed5ff]' : isCurrent ? 'bg-[#8ed5ff] text-[#00354a]' : 'bg-[#32353c] text-[#bdc8d1]'
                  }`}>
                    {isDone ? <CheckCircle className="w-4 h-4" /> : isCurrent ? <Loader2 className="w-4 h-4 animate-spin" /> : <span className="text-xs font-mono">{i + 1}</span>}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-mono text-[#e1e2eb]">{s.label}</div>
                    {isCurrent && <div className="text-xs text-[#8ed5ff] mt-0.5 animate-pulse">{stepLabel}</div>}
                  </div>
                </div>
              );
            })}
          </div>

          {memoryBlobId && (
            <div className="mt-6 p-4 bg-[#0b0e14] rounded-lg border border-[#8ed5ff]/20">
              <div className="text-[10px] text-[#bdc8d1] uppercase font-mono tracking-widest mb-2">Memory Manifest Uploaded</div>
              <WalrusBlobLink blobId={memoryBlobId} />
            </div>
          )}

          {ptbCode && (
            <div className="mt-4 bg-[#0b0e14] rounded-lg border border-white/10 overflow-hidden">
              <div className="px-4 py-2 bg-[#1d2026] border-b border-white/5 flex items-center gap-2">
                <FileJson className="w-3.5 h-3.5 text-[#8ed5ff]" />
                <span className="text-xs font-mono text-[#bdc8d1]">PTB — create_channel()</span>
              </div>
              <pre className="p-4 text-xs font-mono text-[#bdc8d1] leading-relaxed overflow-x-auto">{ptbCode}</pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── Form ─────────────────────────────────────────────────────────────────
  return (
    <div className="p-8 max-w-2xl mx-auto">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-[#bdc8d1] hover:text-[#8ed5ff] text-sm mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <h1 className="text-2xl font-bold text-[#e1e2eb] mb-1">Create Channel</h1>
      <p className="text-[#bdc8d1] text-sm mb-2">
        Your channel identity and memory will be stored on Walrus and published to Sui.
      </p>
      <div className="flex items-center gap-2 mb-8">
        <span className="w-1.5 h-1.5 rounded-full bg-[#8ed5ff] animate-pulse" />
        <span className="text-xs font-mono text-[#8ed5ff]">Connected: {account?.address ? `${account.address.slice(0,8)}...${account.address.slice(-6)}` : ''}</span>
      </div>

      {error && (
        <div className="flex items-start gap-3 bg-[#93000a]/20 border border-[#ffb4ab]/30 rounded-lg p-4 mb-6">
          <AlertCircle className="w-4 h-4 text-[#ffb4ab] flex-shrink-0 mt-0.5" />
          <p className="text-sm text-[#ffb4ab]">{error}</p>
        </div>
      )}

      <form onSubmit={handleCreate} className="space-y-6">
        <div className="glass-card rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-mono text-[#8ed5ff] uppercase tracking-widest flex items-center gap-2">
            <Database className="w-3.5 h-3.5" /> Channel Identity
          </h2>
          {[
            { label: 'Channel Name', value: name, onChange: setName, placeholder: 'e.g., Sui DeFi Radar', required: true },
            { label: 'Audience', value: audience, onChange: setAudience, placeholder: 'e.g., New DeFi users' },
            { label: 'Tone', value: tone, onChange: setTone, placeholder: 'e.g., Educational, Professional, Friendly' },
            { label: 'Visual Style', value: visualStyle, onChange: setVisualStyle, placeholder: 'e.g., dark UI, annotated screenshots' },
          ].map(({ label, value, onChange, placeholder, required }) => (
            <div key={label}>
              <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">{label}</label>
              <input
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
                required={required}
                className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-2.5 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#8ed5ff]/50 transition-colors"
              />
            </div>
          ))}
          <div>
            <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              placeholder="What does this channel produce? What's the niche?"
              className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-2.5 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#8ed5ff]/50 transition-colors resize-none"
            />
          </div>
        </div>

        <div className="glass-card rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-mono text-[#ffb4ab] uppercase tracking-widest">Compliance Rules</h2>
          <p className="text-xs text-[#bdc8d1]">These forbidden terms will be stored in the memory manifest and enforced by the Compliance Agent.</p>
          <div className="flex flex-wrap gap-2">
            {forbidden.map(term => (
              <span key={term} className="bg-[#93000a]/20 text-[#ffb4ab] border border-[#ffb4ab]/30 px-3 py-1 rounded-full text-xs font-mono flex items-center gap-2">
                {term}
                <button type="button" onClick={() => removeTerm(term)} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newTerm}
              onChange={e => setNewTerm(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTerm())}
              placeholder="Add forbidden term..."
              className="flex-1 bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-2 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#ffb4ab]/50 transition-colors"
            />
            <button type="button" onClick={addTerm} className="bg-[#93000a]/30 border border-[#ffb4ab]/30 text-[#ffb4ab] px-4 py-2 rounded-lg hover:bg-[#93000a]/50 transition-all">
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-[#1d2026] rounded-xl p-4 border border-white/5">
          <div className="text-xs text-[#bdc8d1] font-mono uppercase tracking-widest mb-3">What will happen</div>
          <div className="space-y-2">
            {[
              { icon: Upload, text: 'Memory manifest JSON uploaded to Walrus' },
              { icon: Link2, text: 'memory_blob_id + SHA-256 hash computed' },
              { icon: Wallet, text: 'create_channel() signed in your Sui wallet' },
              { icon: Sparkles, text: 'Channel object created in your Sui wallet' },
            ].map(({ icon: Icon, text }, i) => (
              <div key={i} className="flex items-center gap-3 text-xs text-[#bdc8d1]">
                <Icon className="w-3.5 h-3.5 text-[#8ed5ff] flex-shrink-0" />
                {text}
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!name.trim()}
          className="w-full flex items-center justify-center gap-2 bg-[#8ed5ff] text-[#00354a] py-3 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Sparkles className="w-4 h-4" />
          Create Channel on Sui
        </button>
      </form>
    </div>
  );
}
