'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Copy,
  FolderPlus,
  Layers,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AssetMedia } from '@/components/AssetMedia';
import { useWorkspace } from '@/components/WorkspaceProvider';
import {
  computeDashboardStats,
  formatCurrency,
  formatDuration,
} from '@/lib/logic';
import type {
  AspectRatioOption,
  ProjectCategory,
  ProjectStatus,
  TargetPlatform,
} from '@/lib/types';

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const autostart = searchParams.get('autostart') === '1';

  const {
    isLoading,
    loadError,
    settings,
    projects,
    shots,
    takes,
    characters,
    prompts,
    expenses,
    hasSampleData,
    completeOnboarding,
    removeSampleData,
    saveProject,
    resolveAssetUrl,
    notify,
  } = useWorkspace();

  const [createOpen, setCreateOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Short Film');
  const [targetPlatform, setTargetPlatform] = useState<TargetPlatform>('YouTube');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('16:9');
  const [plannedDurationSec, setPlannedDurationSec] = useState(20);
  const [status, setStatus] = useState<ProjectStatus>('Planning');

  const stats = useMemo(
    () =>
      computeDashboardStats({
        projects,
        shots,
        takes,
        expenses,
        preferredCurrency: settings.preferredCurrency,
      }),
    [expenses, projects, settings.preferredCurrency, shots, takes]
  );

  const recentProjects = useMemo(() => projects.slice(0, 4), [projects]);
  const recentPrompts = useMemo(() => prompts.slice(0, 3), [prompts]);
  const recentCharacters = useMemo(() => characters.slice(0, 3), [characters]);
  const pendingTakes = useMemo(
    () =>
      takes
        .filter((t) => {
          if (t.status !== 'Generated' && t.status !== 'In Review') return false;
          const parentShot = shots.find((s) => s.id === t.shotId);
          return parentShot ? parentShot.status !== 'Approved' : true;
        })
        .slice(0, 4),
    [shots, takes]
  );
  const recentActivity = useMemo(
    () =>
      [...takes]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [takes]
  );

  const continueProject = useMemo(
    () =>
      projects.find((p) => p.status !== 'Archived' && p.status !== 'Completed') ||
      projects[0],
    [projects]
  );

  const handleCopyPrompt = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      notify('Prompt copied to clipboard', 'success');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      notify('Clipboard permission unavailable', 'error');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await saveProject({
      title: title.trim(),
      description: description.trim(),
      category,
      targetPlatform,
      aspectRatio,
      plannedDurationSec: Number(plannedDurationSec) || 15,
      status,
    });
    setCreateOpen(false);
    setTitle('');
    setDescription('');
    router.push(`/workspace/projects/view?id=${created.id}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-black/10 dark:bg-white/10" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6">
        <h1 className="text-lg font-bold text-red-400">Storage Error</h1>
        <p className="mt-2 text-sm text-neutral-300">{loadError}</p>
      </div>
    );
  }

  // Polished Onboarding screen for first-time local-first launch (bypassed via ?autostart=1)
  if (!settings.onboardingCompleted && projects.length === 0 && !autostart) {
    return (
      <div className="mx-auto max-w-5xl py-6 sm:py-10">
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 sm:p-10">
          <p className="text-xs font-semibold text-violet-500">
            TAKELOG · Local-First Production Workspace
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl sm:text-4xl font-bold tracking-tight">
            Your creative production memory starts here.
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
            Everything you record stays in your browser&apos;s IndexedDB storage. No accounts,
            no cloud uploads, and no AI generation calls.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-5">
            {[
              { n: '1', t: 'Create a project', d: 'Set aspect ratio, duration, and target platform.' },
              { n: '2', t: 'Save characters & refs', d: 'Lock visual traits and reference stills.' },
              { n: '3', t: 'Organize prompts', d: 'Version prompts and negative constraints.' },
              { n: '4', t: 'Track every take', d: 'Compare attempts and approve winning clips.' },
              { n: '5', t: 'Export records', d: 'Download portable JSON or full project ZIPs.' },
            ].map((step) => (
              <div
                key={step.n}
                className="rounded-xl border border-black/10 dark:border-white/[0.08] bg-[#F7F8FA] dark:bg-[#101114] p-4"
              >
                <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-violet-500">
                  0{step.n}
                </span>
                <h2 className="mt-1.5 text-sm font-bold">{step.t}</h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {step.d}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => completeOnboarding('empty')}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Start with Empty Workspace</span>
            </button>
            <button
              type="button"
              onClick={() => completeOnboarding('sample')}
              className="inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
            >
              <Layers className="h-4 w-4" />
              <span>Load Optional Sample Data</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await completeOnboarding('sample');
                router.push('/workspace/projects/view?id=sample_proj_after_tide');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-600/10 px-4 py-2.5 text-sm font-semibold text-blue-500 hover:bg-blue-600/20 transition-colors whitespace-nowrap"
            >
              <Play className="h-4 w-4" />
              <span>Explore Demonstration Project</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Production Dashboard
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Live summary calculated directly from your local studio records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap shrink-0"
        >
          <FolderPlus className="h-4 w-4" />
          <span>Create New Project</span>
        </button>
      </div>

      {/* Clearly labeled Sample Data Banner */}
      {hasSampleData && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-blue-400" />
            <span className="text-neutral-700 dark:text-neutral-200">
              Sample demonstration data is currently loaded and tagged as <strong className="font-semibold">Sample</strong>. Your own records remain untouched when removing it.
            </span>
          </div>
          <button
            type="button"
            onClick={removeSampleData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-white dark:bg-[#191B21] px-3 py-1.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove Sample Data</span>
          </button>
        </div>
      )}

      {/* Calculated Stats Grid */}
      <section aria-label="Production overview metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[
            { label: 'Total Projects', value: String(stats.totalProjects) },
            { label: 'Active Projects', value: String(stats.activeProjects) },
            { label: 'Recorded Clips', value: String(stats.totalRecordedClips) },
            { label: 'Awaiting Approval', value: String(stats.clipsAwaitingApproval) },
            { label: 'Approved Clips', value: String(stats.approvedClips) },
            {
              label: 'Recorded Spend',
              value: formatCurrency(
                stats.totalExpenditureInPreferredCurrency,
                settings.preferredCurrency
              ),
            },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-4"
            >
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {metric.label}
              </p>
              <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums tracking-tight">
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Access Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Continue Working */}
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Continue Working</h2>
            <Link
              href="/workspace/projects"
              className="text-xs font-semibold text-violet-500 hover:underline"
            >
              All Projects
            </Link>
          </div>
          {continueProject ? (
            <div className="mt-4 flex flex-col sm:flex-row gap-4">
              <div className="w-full sm:w-44 aspect-video shrink-0 overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
                <AssetMedia
                  src={resolveAssetUrl(
                    continueProject.thumbnailAssetId,
                    continueProject.thumbnailUrl
                  )}
                  alt={continueProject.title}
                />
              </div>
              <div className="flex flex-1 flex-col justify-between min-w-0">
                <div>
                  <p className="text-xs text-neutral-500">
                    {continueProject.category} · {continueProject.aspectRatio} ·{' '}
                    {continueProject.status}
                  </p>
                  <h3 className="mt-1 text-lg font-bold truncate">
                    {continueProject.title}
                  </h3>
                  <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                    {continueProject.description || 'No project synopsis recorded yet.'}
                  </p>
                </div>
                <div className="mt-4">
                  <Link
                    href={`/workspace/projects/view?id=${continueProject.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 transition-colors"
                  >
                    <span>Open Project Workspace</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-black/15 dark:border-white/15 p-6 text-center">
              <p className="text-sm font-medium">No active projects yet</p>
              <p className="mt-1 text-xs text-neutral-500">
                Create your first project or load a production template to begin organizing shots.
              </p>
            </div>
          )}
        </div>

        {/* Pending Takes */}
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Pending Takes</h2>
            <Link
              href="/workspace/history"
              className="text-xs font-semibold text-violet-500 hover:underline"
            >
              Generation History
            </Link>
          </div>
          {pendingTakes.length === 0 ? (
            <p className="mt-6 text-sm text-neutral-500">
              No takes are currently awaiting review. Log generated attempts inside any shot workspace.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-black/10 dark:divide-white/[0.08]">
              {pendingTakes.map((take) => {
                const shot = shots.find((s) => s.id === take.shotId);
                return (
                  <li key={take.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {shot ? `Shot ${shot.shotNumber}: ${shot.title}` : 'Shot'} —{' '}
                        {take.label}
                      </p>
                      <p className="text-xs text-neutral-500 truncate">
                        {take.provider || 'Unspecified model'} · {take.status}
                      </p>
                    </div>
                    <Link
                      href={`/workspace/projects/view?id=${take.projectId}&shot=${take.shotId}`}
                      className="rounded-lg border border-black/10 dark:border-white/10 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap shrink-0"
                    >
                      Review
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Recently Used Prompts */}
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Recently Used Prompts</h2>
            <Link
              href="/workspace/prompts"
              className="text-xs font-semibold text-violet-500 hover:underline"
            >
              Prompt Library
            </Link>
          </div>
          {recentPrompts.length === 0 ? (
            <p className="mt-6 text-sm text-neutral-500">
              Your saved prompt templates and revisions will appear here.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentPrompts.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-black/10 dark:border-white/[0.08] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold truncate">{p.title}</p>
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(p.id, p.fullPrompt)}
                      className="inline-flex items-center gap-1 rounded-lg border border-black/10 dark:border-white/10 px-2.5 py-1 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                    >
                      {copiedId === p.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {p.category} · {p.provider || 'Any provider'}
                  </p>
                  <p className="mt-2 font-[family-name:var(--font-mono)] text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2">
                    {p.fullPrompt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Edited Characters */}
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Recently Edited Characters</h2>
            <Link
              href="/workspace/characters"
              className="text-xs font-semibold text-violet-500 hover:underline"
            >
              Character Locker
            </Link>
          </div>
          {recentCharacters.length === 0 ? (
            <p className="mt-6 text-sm text-neutral-500">
              Create character profiles to lock physical traits and reference portraits across shots.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentCharacters.map((c) => {
                const thumb =
                  resolveAssetUrl(c.referenceAssetIds[0], c.referenceUrls[0]) || '';
                return (
                  <Link
                    key={c.id}
                    href={`/workspace/characters?highlight=${c.id}`}
                    className="flex items-center gap-3.5 rounded-xl border border-black/10 dark:border-white/[0.08] p-3 hover:border-violet-500/40 transition-colors"
                  >
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
                      <AssetMedia src={thumb} alt={c.name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{c.name}</p>
                      <p className="text-xs text-neutral-500 truncate">
                        {c.ageRange || 'Character profile'} ·{' '}
                        {c.clothingAndAccessories || c.physicalAppearance}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Recently Updated Projects & Recent Generation Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Recently Updated Projects</h2>
            <Link
              href="/workspace/projects"
              className="text-xs font-semibold text-violet-500 hover:underline"
            >
              Manage Projects
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <p className="mt-6 text-sm text-neutral-500">
              No projects created yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-black/10 dark:divide-white/[0.08]">
              {recentProjects.map((p) => {
                const count = shots.filter((s) => s.projectId === p.id).length;
                return (
                  <Link
                    key={p.id}
                    href={`/workspace/projects/view?id=${p.id}`}
                    className="flex items-center justify-between gap-4 py-3 hover:opacity-85 transition-opacity"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{p.title}</p>
                      <p className="text-xs text-neutral-500">
                        {p.category} · {count} shots · {formatDuration(p.plannedDurationSec)} ·{' '}
                        {p.status}
                      </p>
                    </div>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-neutral-500 shrink-0">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Recent Generation Activity</h2>
            <Link
              href="/workspace/history"
              className="text-xs font-semibold text-violet-500 hover:underline"
            >
              Full Log
            </Link>
          </div>
          {recentActivity.length === 0 ? (
            <p className="mt-6 text-sm text-neutral-500">
              No generation takes recorded yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-black/10 dark:divide-white/[0.08]">
              {recentActivity.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      Take #{t.takeNumber} · {t.label}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {t.provider || 'Manual log'} · {t.status}
                    </p>
                  </div>
                  <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-neutral-500 shrink-0">
                    {formatCurrency(t.cost, t.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Create New Project Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create new project"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateProject}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              Create New Project
            </h2>

            <div>
              <label htmlFor="dash-proj-title" className="block text-xs font-semibold mb-1">
                Project Title
              </label>
              <input
                id="dash-proj-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Meridian Autumn Brand Film"
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label htmlFor="dash-proj-desc" className="block text-xs font-semibold mb-1">
                Description
              </label>
              <textarea
                id="dash-proj-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief synopsis or client creative brief"
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dash-proj-cat" className="block text-xs font-semibold mb-1">
                  Category
                </label>
                <select
                  id="dash-proj-cat"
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
                <label htmlFor="dash-proj-plat" className="block text-xs font-semibold mb-1">
                  Target Platform
                </label>
                <select
                  id="dash-proj-plat"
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
                <label htmlFor="dash-proj-ratio" className="block text-xs font-semibold mb-1">
                  Aspect Ratio
                </label>
                <select
                  id="dash-proj-ratio"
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
                <label htmlFor="dash-proj-dur" className="block text-xs font-semibold mb-1">
                  Planned Duration (sec)
                </label>
                <input
                  id="dash-proj-dur"
                  type="number"
                  min={1}
                  value={plannedDurationSec}
                  onChange={(e) => setPlannedDurationSec(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="dash-proj-status" className="block text-xs font-semibold mb-1">
                Initial Status
              </label>
              <select
                id="dash-proj-status"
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

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function WorkspaceDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-neutral-500">
          Loading TAKELOG workspace...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
