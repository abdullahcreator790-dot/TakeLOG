'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Archive,
  Copy,
  Download,
  Edit3,
  FolderPlus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { AssetMedia } from '@/components/AssetMedia';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatDuration } from '@/lib/logic';
import type {
  AspectRatioOption,
  Project,
  ProjectCategory,
  ProjectStatus,
  TargetPlatform,
} from '@/lib/types';

const STATUS_TABS: Array<ProjectStatus | 'All'> = [
  'All',
  'Planning',
  'In Production',
  'Review',
  'Completed',
  'Archived',
];

export default function ProjectsPage() {
  const router = useRouter();
  const {
    projects,
    shots,
    saveProject,
    duplicateProject,
    deleteProject,
    uploadAssetFile,
    resolveAssetUrl,
    downloadProjectZip,
    importProjectArchive,
    notify,
  } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Short Film');
  const [targetPlatform, setTargetPlatform] = useState<TargetPlatform>('YouTube');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('16:9');
  const [customAspectRatio, setCustomAspectRatio] = useState('');
  const [plannedDurationSec, setPlannedDurationSec] = useState(20);
  const [status, setStatus] = useState<ProjectStatus>('Planning');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [thumbnailAssetId, setThumbnailAssetId] = useState<string | undefined>(undefined);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | undefined>(undefined);

  const openCreateModal = () => {
    setEditingProject(null);
    setTitle('');
    setDescription('');
    setCategory('Short Film');
    setTargetPlatform('YouTube');
    setAspectRatio('16:9');
    setCustomAspectRatio('');
    setPlannedDurationSec(20);
    setStatus('Planning');
    setTagsInput('');
    setNotes('');
    setThumbnailAssetId(undefined);
    setThumbnailUrl(undefined);
    setModalOpen(true);
  };

  const openEditModal = (proj: Project) => {
    setEditingProject(proj);
    setTitle(proj.title);
    setDescription(proj.description);
    setCategory(proj.category);
    setTargetPlatform(proj.targetPlatform);
    setAspectRatio(proj.aspectRatio);
    setCustomAspectRatio(proj.customAspectRatio || '');
    setPlannedDurationSec(proj.plannedDurationSec);
    setStatus(proj.status);
    setTagsInput(proj.tags.join(', '));
    setNotes(proj.notes);
    setThumbnailAssetId(proj.thumbnailAssetId);
    setThumbnailUrl(proj.thumbnailUrl);
    setModalOpen(true);
  };

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const asset = await uploadAssetFile(file, { category: 'Thumbnails' });
      setThumbnailAssetId(asset.id);
      setThumbnailUrl(undefined);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed uploading cover', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const saved = await saveProject({
      id: editingProject?.id,
      title: title.trim(),
      description: description.trim(),
      category,
      targetPlatform,
      aspectRatio,
      customAspectRatio: aspectRatio === 'Custom' ? customAspectRatio.trim() : undefined,
      plannedDurationSec: Number(plannedDurationSec) || 15,
      status,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: notes.trim(),
      thumbnailAssetId,
      thumbnailUrl,
      isSample: editingProject?.isSample,
    });
    setModalOpen(false);
    if (!editingProject) {
      router.push(`/workspace/projects/view?id=${saved.id}`);
    }
  };

  const handleImportZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await importProjectArchive(file);
      router.push(`/workspace/projects/view?id=${res.project.id}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Projects
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Create, organize, export, and archive video production workspaces.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip"
            onChange={handleImportZip}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => zipInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>Import Project ZIP</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap"
          >
            <FolderPlus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                statusFilter === tab
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-[#101114] dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects..."
            className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] pl-9 pr-3.5 py-2 text-sm outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">No projects match your view</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Create a new project or import an existing TAKELOG .zip package.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Create Project</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((proj) => {
            const projShots = shots.filter((s) => s.projectId === proj.id);
            const approvedCount = projShots.filter((s) => s.status === 'Approved').length;
            const cover = resolveAssetUrl(proj.thumbnailAssetId, proj.thumbnailUrl);

            return (
              <article
                key={proj.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]"
              >
                <div>
                  <Link href={`/workspace/projects/view?id=${proj.id}`} className="block aspect-video bg-[#101114]">
                    <AssetMedia src={cover} alt={proj.title} />
                  </Link>

                  <div className="p-5">
                    <p className="text-xs text-neutral-500">
                      {proj.category} · {proj.targetPlatform} · {proj.aspectRatio}
                      {proj.isSample ? ' · Sample' : ''}
                    </p>
                    <Link
                      href={`/workspace/projects/view?id=${proj.id}`}
                      className="mt-1.5 block font-[family-name:var(--font-display)] text-lg font-bold tracking-tight hover:text-violet-500 transition-colors"
                    >
                      {proj.title}
                    </Link>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 line-clamp-2">
                      {proj.description || 'No description added.'}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-[family-name:var(--font-mono)] text-neutral-500 tabular-nums">
                      <span>{projShots.length} shots</span>
                      <span aria-hidden="true">·</span>
                      <span>{approvedCount} approved</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDuration(proj.plannedDurationSec)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{proj.status}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-black/10 dark:border-white/[0.08] px-4 py-3">
                  <Link
                    href={`/workspace/projects/view?id=${proj.id}`}
                    className="text-xs font-semibold text-violet-500 hover:underline"
                  >
                    Open Workspace
                  </Link>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(proj)}
                      aria-label={`Edit ${proj.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateProject(proj.id)}
                      aria-label={`Duplicate ${proj.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5 hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadProjectZip(proj.id)}
                      aria-label={`Export ZIP for ${proj.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5 hover:text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    {proj.status !== 'Archived' && (
                      <button
                        type="button"
                        onClick={() => saveProject({ ...proj, status: 'Archived' })}
                        aria-label={`Archive ${proj.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5 hover:text-amber-400"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteProject(proj.id)}
                      aria-label={`Delete ${proj.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingProject ? 'Edit project' : 'Create project'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              {editingProject ? `Edit "${editingProject.title}"` : 'New Project'}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="proj-title" className="block text-xs font-semibold mb-1">
                  Project Title
                </label>
                <input
                  id="proj-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="proj-desc" className="block text-xs font-semibold mb-1">
                  Description
                </label>
                <textarea
                  id="proj-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label htmlFor="proj-cat" className="block text-xs font-semibold mb-1">
                  Production Category
                </label>
                <select
                  id="proj-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  {[
                    'Advertisement',
                    'YouTube Video',
                    'Documentary',
                    'Short Film',
                    'Social Media Video',
                    'Music Video',
                    'Custom',
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="proj-platform" className="block text-xs font-semibold mb-1">
                  Target Platform
                </label>
                <select
                  id="proj-platform"
                  value={targetPlatform}
                  onChange={(e) => setTargetPlatform(e.target.value as TargetPlatform)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  {['YouTube', 'TikTok', 'Instagram', 'Facebook', 'Other'].map((pl) => (
                    <option key={pl} value={pl}>
                      {pl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="proj-ratio" className="block text-xs font-semibold mb-1">
                  Aspect Ratio
                </label>
                <select
                  id="proj-ratio"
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
                <label htmlFor="proj-dur" className="block text-xs font-semibold mb-1">
                  Planned Duration (seconds)
                </label>
                <input
                  id="proj-dur"
                  type="number"
                  min={1}
                  value={plannedDurationSec}
                  onChange={(e) => setPlannedDurationSec(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>

              {aspectRatio === 'Custom' && (
                <div>
                  <label htmlFor="proj-custom-ar" className="block text-xs font-semibold mb-1">
                    Custom Aspect Ratio
                  </label>
                  <input
                    id="proj-custom-ar"
                    type="text"
                    value={customAspectRatio}
                    onChange={(e) => setCustomAspectRatio(e.target.value)}
                    placeholder="e.g., 2.39:1"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label htmlFor="proj-status" className="block text-xs font-semibold mb-1">
                  Project Status
                </label>
                <select
                  id="proj-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  {['Planning', 'In Production', 'Review', 'Completed', 'Archived'].map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="proj-tags" className="block text-xs font-semibold mb-1">
                  Tags (comma separated)
                </label>
                <input
                  id="proj-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="brand, launch, winter"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="proj-cover" className="block text-xs font-semibold mb-1">
                  Cover Thumbnail Image
                </label>
                <input
                  id="proj-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleThumbUpload}
                  className="block w-full text-xs text-neutral-500 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-600/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-violet-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="proj-notes" className="block text-xs font-semibold mb-1">
                  Production Notes
                </label>
                <textarea
                  id="proj-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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
                {editingProject ? 'Save Changes' : 'Create Project'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
