'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { Channel } from '@/lib/supabase';
import { Save, Loader2, Plus, X, CheckCircle, ChevronDown } from 'lucide-react';

export default function SettingsPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [channelOpen, setChannelOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tone, setTone] = useState('');
  const [audience, setAudience] = useState('');
  const [visualStyle, setVisualStyle] = useState('');
  const [forbidden, setForbidden] = useState<string[]>([]);
  const [newTerm, setNewTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabase
      .from('channels')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const chs = (data ?? []) as Channel[];
        setChannels(chs);
        if (chs.length > 0) loadChannel(chs[0]);
        setLoading(false);
      });
  }, []);

  const loadChannel = (ch: Channel) => {
    setSelectedId(ch.id);
    setName(ch.name ?? '');
    setDescription(ch.description ?? '');
    setTone(ch.tone ?? '');
    setAudience(ch.audience ?? '');
    setVisualStyle(ch.visual_style ?? '');
    setForbidden(ch.forbidden_terms ?? []);
  };

  const addTerm = () => {
    if (newTerm.trim() && !forbidden.includes(newTerm.trim())) {
      setForbidden(prev => [...prev, newTerm.trim()]);
      setNewTerm('');
    }
  };

  const removeTerm = (term: string) => setForbidden(prev => prev.filter(t => t !== term));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    await supabase.from('channels').update({
      name, description, tone, audience, visual_style: visualStyle, forbidden_terms: forbidden,
    }).eq('id', selectedId);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) {
    return (
      <div className="p-8 max-w-2xl mx-auto flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-6 h-6 text-[#8ed5ff] animate-spin" />
      </div>
    );
  }

  if (channels.length === 0) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-[#e1e2eb] mb-4">Channel Settings</h1>
        <div className="glass-card rounded-xl p-8 text-center">
          <p className="text-[#bdc8d1] text-sm mb-4">No channels found. Create your first channel to configure settings.</p>
          <a
            href="/channel/new"
            className="inline-flex items-center gap-2 bg-[#8ed5ff] text-[#00354a] px-5 py-2.5 rounded-lg font-bold text-sm hover:brightness-110 transition-all"
          >
            Create Channel
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-[#e1e2eb] mb-1">Channel Settings</h1>
      <p className="text-[#bdc8d1] text-sm mb-8">Configure your channel&apos;s AI memory, tone, and content guidelines.</p>

      {/* Channel Selector */}
      {channels.length > 1 && (
        <div className="mb-6">
          <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">Editing Channel</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setChannelOpen(v => !v)}
              className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-3 text-left text-sm font-mono flex items-center justify-between focus:outline-none focus:border-[#8ed5ff]/50 hover:border-white/20 transition-colors"
            >
              <span className="text-[#e1e2eb]">{channels.find(c => c.id === selectedId)?.name ?? 'Select channel'}</span>
              <ChevronDown className={`w-4 h-4 text-[#87929a] transition-transform ${channelOpen ? 'rotate-180' : ''}`} />
            </button>
            {channelOpen && (
              <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-[#1d2026] border border-white/10 rounded-lg overflow-hidden shadow-xl">
                {channels.map(ch => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => { loadChannel(ch); setChannelOpen(false); }}
                    className={`w-full px-4 py-3 text-left text-sm font-mono hover:bg-[#272a31] transition-colors ${selectedId === ch.id ? 'text-[#8ed5ff]' : 'text-[#e1e2eb]'}`}
                  >
                    {ch.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-card rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-mono text-[#8ed5ff] uppercase tracking-widest">Channel Identity</h2>

          {[
            { label: 'Channel Name', value: name, onChange: setName, placeholder: 'e.g., Sui DeFi Radar' },
            { label: 'Audience', value: audience, onChange: setAudience, placeholder: 'e.g., New DeFi users' },
            { label: 'Tone', value: tone, onChange: setTone, placeholder: 'e.g., Educational, Professional' },
            { label: 'Visual Style', value: visualStyle, onChange: setVisualStyle, placeholder: 'e.g., dark UI, annotated screenshots' },
          ].map(({ label, value, onChange, placeholder }) => (
            <div key={label}>
              <label className="block text-xs text-[#bdc8d1] uppercase tracking-widest font-mono mb-2">{label}</label>
              <input
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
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
              className="w-full bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-2.5 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#8ed5ff]/50 transition-colors resize-none"
            />
          </div>
        </div>

        <div className="glass-card rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-mono text-[#ffb4ab] uppercase tracking-widest">Forbidden Terms</h2>
          <div className="flex flex-wrap gap-2">
            {forbidden.map(term => (
              <span key={term} className="bg-[#93000a]/20 text-[#ffb4ab] border border-[#ffb4ab]/30 px-3 py-1 rounded-full text-xs font-mono flex items-center gap-2">
                {term}
                <button type="button" onClick={() => removeTerm(term)} className="hover:text-white transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {forbidden.length === 0 && (
              <span className="text-xs text-[#87929a] font-mono">No forbidden terms yet.</span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              value={newTerm}
              onChange={e => setNewTerm(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTerm())}
              placeholder="Add forbidden term..."
              className="flex-1 bg-[#0b0e14] border border-white/10 rounded-lg px-4 py-2 text-[#e1e2eb] text-sm font-mono placeholder-[#87929a] focus:outline-none focus:border-[#ffb4ab]/50 transition-colors"
            />
            <button
              type="button"
              onClick={addTerm}
              className="bg-[#93000a]/30 border border-[#ffb4ab]/30 text-[#ffb4ab] px-4 py-2 rounded-lg hover:bg-[#93000a]/50 transition-all"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || !selectedId}
          className="w-full flex items-center justify-center gap-2 bg-[#8ed5ff] text-[#00354a] py-3 rounded-lg font-bold text-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
