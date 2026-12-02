'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Edit3, Play, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatDuration } from '@/lib/logic';
import type { AspectRatioOption, TemplateRecord } from '@/lib/types';

export default function TemplatesPage() {
  const router = useRouter();
  const {
    templates,
    saveTemplate,
    duplicateTemplate,
    deleteTemplate,
    applyTemplateToProject,
    saveCharacter,
    savePrompt,
  } = useWorkspace();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TemplateRecord | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TemplateRecord['type']>('project');
  const [category, setCategory] = useState('Advertisement');
  const [description, setDescription] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('16:9');
  const [plannedDurationSec, setPlannedDurationSec] = useState(20);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setType('project');
    setCategory('Advertisement');
    setDescription('');
    setAspectRatio('16:9');
    setPlannedDurationSec(20);
    setModalOpen(true);
  };

  const openEdit = (t: TemplateRecord) => {
    setEditing(t);
    setTitle(t.title);
    setType(t.type);
    setCategory(t.category);
    setDescription(t.description);
    setAspectRatio(t.aspectRatio);
    setPlannedDurationSec(t.plannedDurationSec);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveTemplate({
      id: editing?.id,
      title: title.trim(),
      type,
      category: category.trim(),
      description: description.trim(),
      aspectRatio,
      plannedDurationSec: Number(plannedDurationSec) || 15,
      defaultShots: editing?.defaultShots,
      defaultPrompt: editing?.defaultPrompt,
      characterScaffold: editing?.characterScaffold,
    });
    setModalOpen(false);
  };

  const handleUseTemplate = async (tpl: TemplateRecord) => {
    if (tpl.type === 'character' && tpl.characterScaffold) {
      await saveCharacter({
        name: `New ${tpl.title}`,
        ...tpl.characterScaffold,
      });
      router.push('/workspace/characters');
      return;
    }
    if (tpl.type === 'prompt' && tpl.defaultPrompt) {
      await savePrompt({
        title: tpl.defaultPrompt.title,
        category: tpl.defaultPrompt.category,
        fullPrompt: tpl.defaultPrompt.fullPrompt,
        negativePrompt: tpl.defaultPrompt.negativePrompt,
        provider: tpl.defaultPrompt.provider,
      });
      router.push('/workspace/prompts');
      return;
    }
    const created = await applyTemplateToProject(tpl.id);
    router.push(`/workspace/projects/view?id=${created.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Production Templates
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Launch pre-structured commercials, short films, character sheets, and camera prompt blueprints.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Create Template</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {templates.map((tpl) => (
          <article
            key={tpl.id}
            className="flex flex-col justify-between rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6"
          >
            <div>
              <p className="text-xs text-neutral-500 capitalize">
                {tpl.type} · {tpl.category} · {tpl.aspectRatio}
                {tpl.plannedDurationSec > 0
                  ? ` · ${formatDuration(tpl.plannedDurationSec)}`
                  : ''}
              </p>
              <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-lg font-bold">
                {tpl.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                {tpl.description}
              </p>
              {tpl.defaultShots && (
                <p className="mt-3 font-[family-name:var(--font-mono)] text-xs text-neutral-500">
                  Includes {tpl.defaultShots.length} pre-structured shots
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-black/10 dark:border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => handleUseTemplate(tpl)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Use Template</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  aria-label={`Edit ${tpl.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 dark:border-white/10"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => duplicateTemplate(tpl.id)}
                  aria-label={`Duplicate ${tpl.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 dark:border-white/10"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                {!tpl.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() => deleteTemplate(tpl.id)}
                    aria-label={`Delete ${tpl.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 dark:border-white/10 text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              {editing ? `Edit "${editing.title}"` : 'Create Custom Template'}
            </h2>
            <div>
              <label htmlFor="tpl-title" className="block text-xs font-semibold mb-1">
                Template Title
              </label>
              <input
                id="tpl-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tpl-type" className="block text-xs font-semibold mb-1">
                  Type
                </label>
                <select
                  id="tpl-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as TemplateRecord['type'])}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  <option value="project">Project</option>
                  <option value="character">Character</option>
                  <option value="prompt">Prompt</option>
                </select>
              </div>
              <div>
                <label htmlFor="tpl-cat" className="block text-xs font-semibold mb-1">
                  Category
                </label>
                <input
                  id="tpl-cat"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="tpl-ar" className="block text-xs font-semibold mb-1">
                  Aspect Ratio
                </label>
                <select
                  id="tpl-ar"
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatioOption)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  {['16:9', '9:16', '1:1', '4:5', 'Custom'].map((ar) => (
                    <option key={ar} value={ar}>
                      {ar}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tpl-dur" className="block text-xs font-semibold mb-1">
                  Planned Duration (sec)
                </label>
                <input
                  id="tpl-dur"
                  type="number"
                  min={0}
                  value={plannedDurationSec}
                  onChange={(e) => setPlannedDurationSec(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="tpl-desc" className="block text-xs font-semibold mb-1">
                Description
              </label>
              <textarea
                id="tpl-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
              />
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
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white"
              >
                Save Template
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
