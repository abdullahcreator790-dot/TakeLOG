'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  History,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { PromptCategory, PromptRecord } from '@/lib/types';

const CATEGORIES: Array<PromptCategory | 'All'> = [
  'All',
  'Video Generation',
  'Image References',
  'Character Consistency',
  'Camera Movement',
  'Cinematography',
  'Lighting',
  'Environment',
  'Animation',
  'Transitions',
  'General',
];

export default function PromptsPage() {
  const {
    prompts,
    projects,
    savePrompt,
    duplicatePrompt,
    togglePromptFavorite,
    deletePrompt,
    notify,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PromptCategory | 'All'>('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PromptRecord | null>(null);
  const [historyPrompt, setHistoryPrompt] = useState<PromptRecord | null>(null);
  const [compareVerA, setCompareVerA] = useState<number>(1);
  const [compareVerB, setCompareVerB] = useState<number>(2);

  // Form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PromptCategory>('Video Generation');
  const [fullPrompt, setFullPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [provider, setProvider] = useState('');
  const [projectId, setProjectId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setCategory('Video Generation');
    setFullPrompt('');
    setNegativePrompt('');
    setProvider('');
    setProjectId('');
    setTagsInput('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (p: PromptRecord) => {
    setEditing(p);
    setTitle(p.title);
    setCategory(p.category);
    setFullPrompt(p.fullPrompt);
    setNegativePrompt(p.negativePrompt);
    setProvider(p.provider);
    setProjectId(p.projectId || '');
    setTagsInput(p.tags.join(', '));
    setNotes(p.notes);
    setModalOpen(true);
  };

  const openHistory = (p: PromptRecord) => {
    setHistoryPrompt(p);
    const vers = p.versions || [];
    if (vers.length >= 2) {
      setCompareVerA(vers[0].version);
      setCompareVerB(vers[vers.length - 1].version);
    } else if (vers.length === 1) {
      setCompareVerA(vers[0].version);
      setCompareVerB(vers[0].version);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !fullPrompt.trim()) return;
    await savePrompt({
      id: editing?.id,
      title: title.trim(),
      category,
      fullPrompt: fullPrompt.trim(),
      negativePrompt: negativePrompt.trim(),
      provider: provider.trim(),
      projectId: projectId || undefined,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: notes.trim(),
      isSample: editing?.isSample,
    });
    setModalOpen(false);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      notify('Prompt copied', 'success');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      notify('Clipboard unavailable', 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prompts.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (favoritesOnly && !p.isFavorite) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.fullPrompt.toLowerCase().includes(q) ||
        p.provider.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, favoritesOnly, prompts, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Prompt Library
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Search, favorite, duplicate, and compare prompt revisions without losing earlier versions.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Save Prompt</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter prompt category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as PromptCategory | 'All')}
            className="rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] px-3.5 py-2 text-xs font-semibold"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((f) => !f)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              favoritesOnly
                ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                : 'border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21]'
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            <span>Favorites Only</span>
          </button>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prompts, models, tags..."
            className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] pl-9 pr-3.5 py-2 text-sm outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Prompts List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">No prompts saved matching filters</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Save your first camera, character consistency, or video generation prompt.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map((p) => {
            const projTitle = projects.find((pr) => pr.id === p.projectId)?.title;
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-neutral-500">
                        {p.category} · {p.provider || 'Any model'}
                        {projTitle ? ` · ${projTitle}` : ''} · v{p.versions?.length || 1}
                      </p>
                      <h2 className="mt-1 text-lg font-bold tracking-tight">{p.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePromptFavorite(p.id)}
                      aria-label={`Favorite ${p.title}`}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                        p.isFavorite
                          ? 'text-amber-400'
                          : 'text-neutral-400 hover:text-amber-400'
                      }`}
                    >
                      <Star className="h-4 w-4" fill={p.isFavorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <p className="mt-3 rounded-xl border border-black/10 dark:border-white/[0.08] bg-[#F7F8FA] dark:bg-[#101114] p-3.5 font-[family-name:var(--font-mono)] text-xs leading-relaxed">
                    {p.fullPrompt}
                  </p>

                  {p.negativePrompt && (
                    <p className="mt-2 font-[family-name:var(--font-mono)] text-xs text-neutral-500">
                      Negative: {p.negativePrompt}
                    </p>
                  )}

                  {p.notes && (
                    <p className="mt-2 text-xs text-neutral-500">{p.notes}</p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 dark:border-white/[0.08] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(p.id, p.fullPrompt)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
                    >
                      {copiedId === p.id ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedId === p.id ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicatePrompt(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openHistory(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <History className="h-3.5 w-3.5" />
                      <span>Versions ({p.versions?.length || 1})</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => deletePrompt(p.id)}
                    aria-label={`Delete ${p.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Prompt Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              {editing ? `Edit "${editing.title}" (saves new version)` : 'Save Prompt'}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="pr-title" className="block text-xs font-semibold mb-1">
                  Prompt Title
                </label>
                <input
                  id="pr-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pr-cat" className="block text-xs font-semibold mb-1">
                  Category
                </label>
                <select
                  id="pr-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PromptCategory)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pr-prov" className="block text-xs font-semibold mb-1">
                  Associated Provider / Model
                </label>
                <input
                  id="pr-prov"
                  type="text"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="e.g., Runway Gen-4, Kling"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pr-full" className="block text-xs font-semibold mb-1">
                  Full Prompt
                </label>
                <textarea
                  id="pr-full"
                  rows={4}
                  required
                  value={fullPrompt}
                  onChange={(e) => setFullPrompt(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 font-[family-name:var(--font-mono)] text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pr-neg" className="block text-xs font-semibold mb-1">
                  Negative Prompt
                </label>
                <input
                  id="pr-neg"
                  type="text"
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 font-[family-name:var(--font-mono)] text-xs"
                />
              </div>

              <div>
                <label htmlFor="pr-proj" className="block text-xs font-semibold mb-1">
                  Associated Project
                </label>
                <select
                  id="pr-proj"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  <option value="">None (Global Library)</option>
                  {projects.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pr-tags" className="block text-xs font-semibold mb-1">
                  Tags
                </label>
                <input
                  id="pr-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="dolly, 35mm, dusk"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pr-notes" className="block text-xs font-semibold mb-1">
                  Revision Notes
                </label>
                <input
                  id="pr-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="What changed in this revision?"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                Save Prompt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Prompt Version History & Comparison Modal */}
      {historyPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setHistoryPrompt(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/[0.08] pb-3">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
                  Version History — {historyPrompt.title}
                </h2>
                <p className="text-xs text-neutral-500">
                  Compare earlier and newer prompt revisions side by side.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryPrompt(null)}
                aria-label="Close version history"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {historyPrompt.versions.length >= 2 && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 rounded-xl border border-violet-500/30 bg-[#F7F8FA] dark:bg-[#101114] p-4">
                {[
                  { label: 'Earlier Version', val: compareVerA, setVal: setCompareVerA },
                  { label: 'Newer Version', val: compareVerB, setVal: setCompareVerB },
                ].map((slot) => {
                  const found =
                    historyPrompt.versions.find((v) => v.version === slot.val) ||
                    historyPrompt.versions[0];
                  return (
                    <div key={slot.label} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-violet-500">
                          {slot.label}
                        </span>
                        <select
                          value={slot.val}
                          onChange={(e) => slot.setVal(Number(e.target.value))}
                          className="rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] px-2 py-1 text-xs"
                        >
                          {historyPrompt.versions.map((v) => (
                            <option key={v.version} value={v.version}>
                              v{v.version} ({new Date(v.savedAt).toLocaleDateString()})
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-3 font-[family-name:var(--font-mono)] text-xs leading-relaxed">
                        {found.prompt}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        Negative: {found.negativePrompt || 'None'} · {found.notes}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-3">
              {[...historyPrompt.versions].reverse().map((v) => (
                <div
                  key={v.version}
                  className="rounded-xl border border-black/10 dark:border-white/[0.08] p-4"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="font-[family-name:var(--font-mono)] font-bold text-violet-500">
                      Version {v.version} · {v.provider || 'Any provider'}
                    </span>
                    <span>{new Date(v.savedAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 font-[family-name:var(--font-mono)] text-xs">
                    {v.prompt}
                  </p>
                  {v.notes && <p className="mt-1.5 text-xs text-neutral-500">{v.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
