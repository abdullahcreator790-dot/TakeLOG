'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Columns2,
  Copy,
  Download,
  Edit3,
  Film,
  Layers,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AssetMedia } from '@/components/AssetMedia';
import { useWorkspace } from '@/components/WorkspaceProvider';
import {
  calculateTotalPlannedDuration,
  formatCurrency,
  formatDuration,
} from '@/lib/logic';
import type {
  AspectRatioOption,
  CurrencyCode,
  ProjectStatus,
  Shot,
  ShotStatus,
  Take,
} from '@/lib/types';

const SHOT_STATUSES: ShotStatus[] = [
  'Planned',
  'Ready to Generate',
  'Generated',
  'In Review',
  'Approved',
  'Rejected',
];

export function ProjectWorkspaceClient({
  initialProjectId,
}: {
  initialProjectId?: string;
}) {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const projectId = initialProjectId || searchParams.get('id') || params?.id || '';
  const focusedShotId = searchParams.get('shot');

  const {
    isLoading,
    settings,
    projects,
    shots,
    takes,
    characters,
    styles,
    locations,
    assetsMeta,
    saveProject,
    saveShot,
    duplicateShot,
    deleteShot,
    reorderProjectShots,
    saveTake,
    decideTake,
    deleteTake,
    uploadAssetFile,
    resolveAssetUrl,
    downloadProjectZip,
    notify,
  } = useWorkspace();

  const project = projects.find((p) => p.id === projectId);
  const projectShots = useMemo(
    () =>
      shots
        .filter((s) => s.projectId === projectId)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [projectId, shots]
  );

  const [selectedShotId, setSelectedShotId] = useState<string | null>(focusedShotId);
  const [shotModalOpen, setShotModalOpen] = useState(false);
  const [editingShot, setEditingShot] = useState<Shot | null>(null);
  const [takeModalOpen, setTakeModalOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<{ url: string; kind: 'image' | 'video'; title: string } | null>(null);

  const activeShot = useMemo(
    () =>
      projectShots.find((s) => s.id === (selectedShotId || focusedShotId)) ||
      projectShots[0] ||
      null,
    [focusedShotId, projectShots, selectedShotId]
  );

  const activeShotTakes = useMemo(
    () =>
      activeShot
        ? takes
            .filter((t) => t.shotId === activeShot.id)
            .sort((a, b) => a.takeNumber - b.takeNumber)
        : [],
    [activeShot, takes]
  );

  // Shot Form State
  const [shotNumber, setShotNumber] = useState('01');
  const [shotTitle, setShotTitle] = useState('');
  const [shotDesc, setShotDesc] = useState('');
  const [plannedDurationSec, setPlannedDurationSec] = useState(5);
  const [mainPrompt, setMainPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [provider, setProvider] = useState('');
  const [modelVersion, setModelVersion] = useState('');
  const [shotSettings, setShotSettings] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('16:9');
  const [resolution, setResolution] = useState('1920x1080');
  const [frameRate, setFrameRate] = useState('24');
  const [seed, setSeed] = useState('');
  const [generationDate, setGenerationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [cost, setCost] = useState(0);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.preferredCurrency);
  const [shotNotes, setShotNotes] = useState('');
  const [shotStatus, setShotStatus] = useState<ShotStatus>('Planned');
  const [characterIds, setCharacterIds] = useState<string[]>([]);
  const [styleIds, setStyleIds] = useState<string[]>([]);
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [attachedAssetId, setAttachedAssetId] = useState<string | undefined>(undefined);
  const [thumbnailAssetId, setThumbnailAssetId] = useState<string | undefined>(undefined);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | undefined>(undefined);

  // Take Form State
  const [takeLabel, setTakeLabel] = useState('');
  const [takePrompt, setTakePrompt] = useState('');
  const [takeNegPrompt, setTakeNegPrompt] = useState('');
  const [takeProvider, setTakeProvider] = useState('');
  const [takeModelVersion, setTakeModelVersion] = useState('');
  const [takeSettings, setTakeSettings] = useState('');
  const [takeSeed, setTakeSeed] = useState('');
  const [takeCost, setTakeCost] = useState(0);
  const [takeCurrency, setTakeCurrency] = useState<CurrencyCode>(settings.preferredCurrency);
  const [takeNotes, setTakeNotes] = useState('');
  const [takeVideoAssetId, setTakeVideoAssetId] = useState<string | undefined>(undefined);
  const [takeThumbAssetId, setTakeThumbAssetId] = useState<string | undefined>(undefined);
  const [alsoLogExpense, setAlsoLogExpense] = useState(true);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-72 rounded-xl bg-black/10 dark:bg-white/10" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 h-72 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]" />
          <div className="lg:col-span-7 h-72 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-10 text-center">
        <h1 className="text-xl font-bold">Project not found</h1>
        <p className="mt-2 text-sm text-neutral-500">
          This project may have been deleted or belongs to a different local backup.
        </p>
        <Link
          href="/workspace/projects"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Projects</span>
        </Link>
      </div>
    );
  }

  const openAddShot = () => {
    setEditingShot(null);
    setShotNumber(String(projectShots.length + 1).padStart(2, '0'));
    setShotTitle('');
    setShotDesc('');
    setPlannedDurationSec(5);
    setMainPrompt('');
    setNegativePrompt('');
    setProvider('');
    setModelVersion('');
    setShotSettings('');
    setAspectRatio(project.aspectRatio);
    setResolution(project.aspectRatio === '9:16' ? '1080x1920' : '1920x1080');
    setFrameRate('24');
    setSeed('');
    setGenerationDate(new Date().toISOString().slice(0, 10));
    setCost(0);
    setCurrency(settings.preferredCurrency);
    setShotNotes('');
    setShotStatus('Planned');
    setCharacterIds([]);
    setStyleIds([]);
    setLocationIds([]);
    setAttachedAssetId(undefined);
    setThumbnailAssetId(undefined);
    setThumbnailUrl(undefined);
    setShotModalOpen(true);
  };

  const openEditShot = (s: Shot) => {
    setEditingShot(s);
    setShotNumber(s.shotNumber);
    setShotTitle(s.title);
    setShotDesc(s.description);
    setPlannedDurationSec(s.plannedDurationSec);
    setMainPrompt(s.mainPrompt);
    setNegativePrompt(s.negativePrompt);
    setProvider(s.provider);
    setModelVersion(s.modelVersion);
    setShotSettings(s.settings);
    setAspectRatio(s.aspectRatio);
    setResolution(s.resolution);
    setFrameRate(s.frameRate);
    setSeed(s.seed);
    setGenerationDate(s.generationDate);
    setCost(s.cost);
    setCurrency(s.currency);
    setShotNotes(s.notes);
    setShotStatus(s.status);
    setCharacterIds(s.characterIds);
    setStyleIds(s.styleIds);
    setLocationIds(s.locationIds);
    setAttachedAssetId(s.attachedAssetId);
    setThumbnailAssetId(s.thumbnailAssetId);
    setThumbnailUrl(s.thumbnailUrl);
    setShotModalOpen(true);
  };

  const handleSaveShot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shotTitle.trim()) return;
    const saved = await saveShot({
      id: editingShot?.id,
      projectId,
      shotNumber: shotNumber.trim() || '01',
      title: shotTitle.trim(),
      description: shotDesc.trim(),
      plannedDurationSec: Math.max(1, Number(plannedDurationSec) || 4),
      mainPrompt: mainPrompt.trim(),
      negativePrompt: negativePrompt.trim(),
      provider: provider.trim(),
      modelVersion: modelVersion.trim(),
      settings: shotSettings.trim(),
      aspectRatio,
      resolution: resolution.trim(),
      frameRate: frameRate.trim(),
      seed: seed.trim(),
      generationDate,
      cost: Number(cost) || 0,
      currency,
      notes: shotNotes.trim(),
      status: shotStatus,
      characterIds,
      styleIds,
      locationIds,
      attachedAssetId,
      thumbnailAssetId,
      thumbnailUrl,
    });
    setSelectedShotId(saved.id);
    setShotModalOpen(false);
    notify(`Saved Shot ${saved.shotNumber}`, 'success');
  };

  const openAddTake = () => {
    if (!activeShot) return;
    setTakeLabel(`Take ${activeShotTakes.length + 1}`);
    setTakePrompt(activeShot.mainPrompt);
    setTakeNegPrompt(activeShot.negativePrompt);
    setTakeProvider(activeShot.provider);
    setTakeModelVersion(activeShot.modelVersion);
    setTakeSettings(activeShot.settings);
    setTakeSeed('');
    setTakeCost(activeShot.cost || 0);
    setTakeCurrency(activeShot.currency || settings.preferredCurrency);
    setTakeNotes('');
    setTakeVideoAssetId(undefined);
    setTakeThumbAssetId(undefined);
    setAlsoLogExpense(true);
    setTakeModalOpen(true);
  };

  const handleSaveTake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShot || !takePrompt.trim()) return;
    await saveTake(
      {
        shotId: activeShot.id,
        projectId,
        label: takeLabel.trim() || `Take ${activeShotTakes.length + 1}`,
        prompt: takePrompt.trim(),
        negativePrompt: takeNegPrompt.trim(),
        provider: takeProvider.trim(),
        modelVersion: takeModelVersion.trim(),
        settings: takeSettings.trim(),
        seed: takeSeed.trim(),
        cost: Number(takeCost) || 0,
        currency: takeCurrency,
        notes: takeNotes.trim(),
        attachedAssetId: takeVideoAssetId,
        thumbnailAssetId: takeThumbAssetId,
      },
      alsoLogExpense
    );
    setTakeModalOpen(false);
  };

  const toggleIdInList = (
    id: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      notify('Prompt copied', 'success');
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      notify('Clipboard unavailable', 'error');
    }
  };

  const totalShotsDuration = calculateTotalPlannedDuration(projectShots);
  const comparedTakes: Take[] = activeShotTakes.filter((t) =>
    compareIds.includes(t.id)
  );

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Project Actions */}
      <div className="flex flex-col gap-4 border-b border-black/10 dark:border-white/[0.08] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <Link href="/workspace/projects" className="hover:underline">
              Projects
            </Link>
            <span>/</span>
            <span>{project.category}</span>
            <span>·</span>
            <span>{project.aspectRatio}</span>
            <span>·</span>
            <span className="font-[family-name:var(--font-mono)] tabular-nums">
              {projectShots.length} shots ({formatDuration(totalShotsDuration)})
            </span>
          </div>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            {project.title}
          </h1>
          {project.description && (
            <p className="mt-1 max-w-3xl text-sm text-neutral-600 dark:text-neutral-300">
              {project.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Project status"
            value={project.status}
            onChange={(e) =>
              saveProject({ ...project, status: e.target.value as ProjectStatus })
            }
            className="rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] px-3 py-2 text-xs font-semibold"
          >
            {['Planning', 'In Production', 'Review', 'Completed', 'Archived'].map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              )
            )}
          </select>

          <Link
            href={`/workspace/timeline?project=${project.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/15 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Timeline</span>
          </Link>

          <button
            type="button"
            onClick={() => downloadProjectZip(project.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/15 dark:border-white/15 px-3.5 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export ZIP</span>
          </button>

          <button
            type="button"
            onClick={openAddShot}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Shot</span>
          </button>
        </div>
      </div>

      {/* Main Split: Shot List + Active Shot Inspector & Takes */}
      {projectShots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">No shots in this project yet</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Add your first shot to log generation prompts, character references, and video takes.
          </p>
          <button
            type="button"
            onClick={openAddShot}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Shot</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Column: Shot Sequence List */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-sm font-bold text-neutral-500">
              Shots ({projectShots.length})
            </h2>
            {projectShots.map((s, index) => {
              const selected = activeShot?.id === s.id;
              const thumb = resolveAssetUrl(s.thumbnailAssetId, s.thumbnailUrl);
              const takeCount = takes.filter((t) => t.shotId === s.id).length;

              return (
                <div
                  key={s.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    selected
                      ? 'border-violet-500 bg-white dark:bg-[#1D2028]'
                      : 'border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]'
                  }`}
                >
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedShotId(s.id)}
                      className="h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-black/10 dark:border-white/10 text-left"
                    >
                      <AssetMedia src={thumb} alt={`Shot ${s.shotNumber}: ${s.title}`} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedShotId(s.id)}
                          className="text-left min-w-0"
                        >
                          <p className="font-[family-name:var(--font-mono)] text-[11px] text-neutral-500 tabular-nums whitespace-nowrap">
                            Shot {s.shotNumber} · {formatDuration(s.startTimeSec)}–
                            {formatDuration(s.endTimeSec)} ({s.plannedDurationSec}s)
                          </p>
                          <h3 className="mt-0.5 text-sm font-bold truncate hover:text-violet-500">
                            {s.title}
                          </h3>
                        </button>
                        <span className="text-[11px] font-semibold text-violet-500 shrink-0 whitespace-nowrap">
                          {s.status}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-neutral-500 line-clamp-1 font-[family-name:var(--font-mono)]">
                        {s.mainPrompt || 'No prompt entered yet'}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-neutral-500">
                          {takeCount} {takeCount === 1 ? 'take' : 'takes'} · {s.provider || 'No model'}
                        </span>
                        <div className="flex items-center gap-1">
                          {s.mainPrompt && (
                            <button
                              type="button"
                              onClick={() => handleCopy(s.id, s.mainPrompt)}
                              aria-label={`Copy prompt for Shot ${s.shotNumber}`}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-black/10 dark:border-white/10 px-2 text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/5"
                            >
                              {copiedId === s.id ? (
                                <Check className="h-3 w-3 text-emerald-500" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>Copy</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => reorderProjectShots(projectId, index, index - 1)}
                            aria-label={`Move Shot ${s.shotNumber} up`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-neutral-500 disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === projectShots.length - 1}
                            onClick={() => reorderProjectShots(projectId, index, index + 1)}
                            aria-label={`Move Shot ${s.shotNumber} down`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-neutral-500 disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Active Shot Details + Takes */}
          {activeShot && (
            <div className="lg:col-span-7 space-y-6">
              <section className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 dark:border-white/[0.08] pb-4">
                  <div>
                    <p className="font-[family-name:var(--font-mono)] text-xs text-neutral-500 tabular-nums">
                      Shot {activeShot.shotNumber} · {formatDuration(activeShot.startTimeSec)}–
                      {formatDuration(activeShot.endTimeSec)} · {activeShot.aspectRatio} ·{' '}
                      {activeShot.resolution} · {activeShot.frameRate}fps
                    </p>
                    <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold">
                      {activeShot.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Shot status"
                      value={activeShot.status}
                      onChange={(e) =>
                        saveShot({ ...activeShot, status: e.target.value as ShotStatus })
                      }
                      className="rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-1.5 text-xs font-semibold"
                    >
                      {SHOT_STATUSES.map((st) => (
                        <option key={st} value={st} className="dark:bg-[#191B21]">
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => openEditShot(activeShot)}
                      className="inline-flex items-center gap-1 rounded-xl border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit Shot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateShot(activeShot.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteShot(activeShot.id)}
                      aria-label={`Delete Shot ${activeShot.shotNumber}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-black/15 dark:border-white/15 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {activeShot.description && (
                  <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-300">
                    {activeShot.description}
                  </p>
                )}

                {/* Prompt & Negative Prompt */}
                <div className="mt-5 space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-500">
                        Main Generation Prompt
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(`main_${activeShot.id}`, activeShot.mainPrompt)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-violet-500 hover:underline"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copy Prompt</span>
                      </button>
                    </div>
                    <p className="mt-1.5 rounded-xl border border-black/10 dark:border-white/[0.08] bg-[#F7F8FA] dark:bg-[#101114] p-3.5 font-[family-name:var(--font-mono)] text-xs leading-relaxed">
                      {activeShot.mainPrompt || 'No main prompt recorded yet.'}
                    </p>
                  </div>

                  {activeShot.negativePrompt && (
                    <div>
                      <span className="text-xs font-semibold text-neutral-500">
                        Negative Prompt
                      </span>
                      <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-neutral-500">
                        {activeShot.negativePrompt}
                      </p>
                    </div>
                  )}
                </div>

                {/* Generation Settings Grid */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-black/10 dark:border-white/[0.08] pt-4 text-xs">
                  <div>
                    <p className="text-neutral-500">Model / Provider</p>
                    <p className="mt-0.5 font-semibold">
                      {activeShot.provider || '—'} {activeShot.modelVersion}
                    </p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Seed</p>
                    <p className="mt-0.5 font-[family-name:var(--font-mono)]">
                      {activeShot.seed || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Cost</p>
                    <p className="mt-0.5 font-[family-name:var(--font-mono)] tabular-nums">
                      {formatCurrency(activeShot.cost, activeShot.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Date</p>
                    <p className="mt-0.5 font-[family-name:var(--font-mono)]">
                      {activeShot.generationDate || '—'}
                    </p>
                  </div>
                </div>

                {/* Linked References */}
                {(activeShot.characterIds.length > 0 ||
                  activeShot.styleIds.length > 0 ||
                  activeShot.locationIds.length > 0) && (
                  <div className="mt-5 border-t border-black/10 dark:border-white/[0.08] pt-4 space-y-2 text-xs">
                    {activeShot.characterIds.length > 0 && (
                      <p>
                        <span className="text-neutral-500 mr-2">Characters:</span>
                        <span className="font-medium">
                          {activeShot.characterIds
                            .map((id) => characters.find((c) => c.id === id)?.name)
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </p>
                    )}
                    {activeShot.styleIds.length > 0 && (
                      <p>
                        <span className="text-neutral-500 mr-2">Styles:</span>
                        <span className="font-medium">
                          {activeShot.styleIds
                            .map((id) => styles.find((st) => st.id === id)?.name)
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </p>
                    )}
                    {activeShot.locationIds.length > 0 && (
                      <p>
                        <span className="text-neutral-500 mr-2">Locations:</span>
                        <span className="font-medium">
                          {activeShot.locationIds
                            .map((id) => locations.find((l) => l.id === id)?.name)
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {/* Attached Media Preview Button */}
                {(activeShot.attachedAssetId || activeShot.thumbnailAssetId || activeShot.thumbnailUrl) && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-black/10 dark:border-white/[0.08] pt-4">
                    {activeShot.attachedAssetId && (
                      <button
                        type="button"
                        onClick={() => {
                          const url = resolveAssetUrl(activeShot.attachedAssetId);
                          const asset = assetsMeta.find((a) => a.id === activeShot.attachedAssetId);
                          if (url) {
                            setPreviewUrl({
                              url,
                              kind: asset?.mimeType.startsWith('video/') ? 'video' : 'image',
                              title: `Shot ${activeShot.shotNumber} Attached Media`,
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>Preview Attached Clip</span>
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* Multiple Takes & Generation History Section */}
              <section className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">
                      Takes &amp; Generation History ({activeShotTakes.length})
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Every recorded attempt is preserved. Approve one take without losing earlier versions.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddTake}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Record Take</span>
                  </button>
                </div>

                {/* Side-by-Side Take Comparison Panel */}
                {comparedTakes.length >= 2 && (
                  <div className="mt-5 rounded-xl border border-violet-500/30 bg-[#F7F8FA] dark:bg-[#101114] p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-500">
                        <Columns2 className="h-3.5 w-3.5" />
                        <span>Side-by-Side Comparison ({comparedTakes.length} takes)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCompareIds([])}
                        className="text-xs text-neutral-500 hover:underline"
                      >
                        Clear Comparison
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {comparedTakes.slice(0, 2).map((tk) => {
                        const mediaSrc = resolveAssetUrl(
                          tk.attachedAssetId || tk.thumbnailAssetId,
                          tk.thumbnailUrl
                        );
                        const isVideo = assetsMeta
                          .find((a) => a.id === tk.attachedAssetId)
                          ?.mimeType.startsWith('video/');
                        return (
                          <div
                            key={tk.id}
                            className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold">
                                Take #{tk.takeNumber} · {tk.label}
                              </span>
                              <span className="text-[11px] font-semibold text-violet-500">
                                {tk.status}
                              </span>
                            </div>
                            <div className="aspect-video overflow-hidden rounded-lg bg-[#101114]">
                              <AssetMedia
                                src={mediaSrc}
                                alt={tk.label}
                                kind={isVideo ? 'video' : 'image'}
                                controls={Boolean(isVideo)}
                              />
                            </div>
                            <p className="font-[family-name:var(--font-mono)] text-[11px] text-neutral-400">
                              {tk.provider} {tk.modelVersion} · Seed {tk.seed || '—'} ·{' '}
                              {formatCurrency(tk.cost, tk.currency)}
                            </p>
                            <p className="font-[family-name:var(--font-mono)] text-xs leading-relaxed">
                              {tk.prompt}
                            </p>
                            {tk.notes && (
                              <p className="text-xs text-neutral-500">{tk.notes}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeShotTakes.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-black/15 dark:border-white/15 p-8 text-center">
                    <p className="text-sm font-medium">No takes logged for this shot yet</p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Record your first generated attempt with its seed, settings, cost, and clip file.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    {activeShotTakes.map((tk) => {
                      const mediaSrc = resolveAssetUrl(
                        tk.attachedAssetId || tk.thumbnailAssetId,
                        tk.thumbnailUrl
                      );
                      const isVideo = assetsMeta
                        .find((a) => a.id === tk.attachedAssetId)
                        ?.mimeType.startsWith('video/');
                      const isCompared = compareIds.includes(tk.id);

                      return (
                        <div
                          key={tk.id}
                          className={`rounded-xl border p-4 ${
                            tk.status === 'Approved'
                              ? 'border-emerald-500/40 bg-emerald-500/5'
                              : 'border-black/10 dark:border-white/[0.08]'
                          }`}
                        >
                          <div className="flex flex-col gap-4 sm:flex-row">
                            <div className="w-full sm:w-40 aspect-video shrink-0 overflow-hidden rounded-lg border border-black/10 dark:border-white/10 bg-[#101114]">
                              <AssetMedia
                                src={mediaSrc}
                                alt={tk.label}
                                kind={isVideo ? 'video' : 'image'}
                                controls={Boolean(isVideo)}
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-[family-name:var(--font-mono)] text-xs font-bold">
                                    Take #{tk.takeNumber}
                                  </span>
                                  <span className="text-sm font-bold">{tk.label}</span>
                                  {tk.isSelected && (
                                    <span className="text-[11px] font-semibold text-blue-500">
                                      Selected
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`text-xs font-semibold ${
                                    tk.status === 'Approved'
                                      ? 'text-emerald-500'
                                      : tk.status === 'Rejected'
                                      ? 'text-red-400'
                                      : 'text-neutral-400'
                                  }`}
                                >
                                  {tk.status}
                                </span>
                              </div>

                              <p className="text-xs text-neutral-500 font-[family-name:var(--font-mono)]">
                                {tk.provider || 'Manual'} {tk.modelVersion} ·{' '}
                                {tk.settings || 'Default settings'} · Seed {tk.seed || '—'} ·{' '}
                                {formatCurrency(tk.cost, tk.currency)}
                              </p>

                              <p className="font-[family-name:var(--font-mono)] text-xs text-neutral-600 dark:text-neutral-300">
                                {tk.prompt}
                              </p>

                              {tk.notes && (
                                <p className="text-xs text-neutral-500">{tk.notes}</p>
                              )}

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => decideTake(tk.id, 'Approved')}
                                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                                >
                                  Approve Take
                                </button>
                                <button
                                  type="button"
                                  onClick={() => decideTake(tk.id, 'Selected')}
                                  className="rounded-lg border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                                >
                                  Select Version
                                </button>
                                <button
                                  type="button"
                                  onClick={() => decideTake(tk.id, 'Rejected')}
                                  className="rounded-lg border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10"
                                >
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCompareIds((prev) =>
                                      isCompared
                                        ? prev.filter((x) => x !== tk.id)
                                        : [...prev.slice(-1), tk.id]
                                    )
                                  }
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                                    isCompared
                                      ? 'border-violet-500 bg-violet-600/15 text-violet-400'
                                      : 'border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
                                  }`}
                                >
                                  {isCompared ? 'Comparing' : 'Compare'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(`tk_${tk.id}`, tk.prompt)}
                                  className="rounded-lg border border-black/15 dark:border-white/15 px-2.5 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                                >
                                  Copy Prompt
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteTake(tk.id)}
                                  aria-label={`Delete Take ${tk.takeNumber}`}
                                  className="ml-auto text-xs text-neutral-500 hover:text-red-400"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* Shot Add / Edit Modal */}
      {shotModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingShot ? 'Edit shot' : 'Add shot'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShotModalOpen(false)}
        >
          <form
            onSubmit={handleSaveShot}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
                {editingShot ? `Edit Shot ${editingShot.shotNumber}` : 'Add New Shot'}
              </h2>
              <button
                type="button"
                onClick={() => setShotModalOpen(false)}
                aria-label="Close shot modal"
                className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="sm:col-span-1">
                <label htmlFor="shot-num" className="block text-xs font-semibold mb-1">
                  Shot #
                </label>
                <input
                  id="shot-num"
                  type="text"
                  value={shotNumber}
                  onChange={(e) => setShotNumber(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm font-[family-name:var(--font-mono)]"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="shot-title" className="block text-xs font-semibold mb-1">
                  Shot Title
                </label>
                <input
                  id="shot-title"
                  type="text"
                  required
                  value={shotTitle}
                  onChange={(e) => setShotTitle(e.target.value)}
                  placeholder="e.g., Opening Exterior Establishing"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="shot-dur" className="block text-xs font-semibold mb-1">
                  Planned Duration (sec)
                </label>
                <input
                  id="shot-dur"
                  type="number"
                  min={1}
                  value={plannedDurationSec}
                  onChange={(e) => setPlannedDurationSec(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-6">
                <label htmlFor="shot-desc" className="block text-xs font-semibold mb-1">
                  Shot Description
                </label>
                <textarea
                  id="shot-desc"
                  rows={2}
                  value={shotDesc}
                  onChange={(e) => setShotDesc(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-6">
                <label htmlFor="shot-prompt" className="block text-xs font-semibold mb-1">
                  Main Generation Prompt
                </label>
                <textarea
                  id="shot-prompt"
                  rows={3}
                  value={mainPrompt}
                  onChange={(e) => setMainPrompt(e.target.value)}
                  placeholder="Subject, lens, camera movement, lighting, texture..."
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
                />
              </div>

              <div className="sm:col-span-6">
                <label htmlFor="shot-neg" className="block text-xs font-semibold mb-1">
                  Negative Prompt
                </label>
                <input
                  id="shot-neg"
                  type="text"
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shot-provider" className="block text-xs font-semibold mb-1">
                  Provider / Model
                </label>
                <input
                  id="shot-provider"
                  type="text"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="e.g., Runway, Kling, Veo"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="shot-version" className="block text-xs font-semibold mb-1">
                  Model Version
                </label>
                <input
                  id="shot-version"
                  type="text"
                  value={modelVersion}
                  onChange={(e) => setModelVersion(e.target.value)}
                  placeholder="e.g., Gen-4 Turbo"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="shot-settings" className="block text-xs font-semibold mb-1">
                  Generation Settings
                </label>
                <input
                  id="shot-settings"
                  type="text"
                  value={shotSettings}
                  onChange={(e) => setShotSettings(e.target.value)}
                  placeholder="CFG 6.5, Motion 4"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shot-ar" className="block text-xs font-semibold mb-1">
                  Aspect Ratio
                </label>
                <select
                  id="shot-ar"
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
              <div className="sm:col-span-2">
                <label htmlFor="shot-res" className="block text-xs font-semibold mb-1">
                  Resolution
                </label>
                <input
                  id="shot-res"
                  type="text"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="shot-fps" className="block text-xs font-semibold mb-1">
                  Frame Rate
                </label>
                <input
                  id="shot-fps"
                  type="text"
                  value={frameRate}
                  onChange={(e) => setFrameRate(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shot-seed" className="block text-xs font-semibold mb-1">
                  Seed
                </label>
                <input
                  id="shot-seed"
                  type="text"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="shot-date" className="block text-xs font-semibold mb-1">
                  Generation Date
                </label>
                <input
                  id="shot-date"
                  type="date"
                  value={generationDate}
                  onChange={(e) => setGenerationDate(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-1">
                <label htmlFor="shot-cost" className="block text-xs font-semibold mb-1">
                  Cost
                </label>
                <input
                  id="shot-cost"
                  type="number"
                  step="0.01"
                  min={0}
                  value={cost}
                  onChange={(e) => setCost(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-1">
                <label htmlFor="shot-curr" className="block text-xs font-semibold mb-1">
                  Currency
                </label>
                <select
                  id="shot-curr"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-2 py-2 text-sm"
                >
                  {['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Attach Character / Style / Location References */}
              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold mb-1.5">
                  Characters ({characterIds.length})
                </span>
                <div className="max-h-28 overflow-y-auto rounded-xl border border-black/10 dark:border-white/10 p-2 space-y-1">
                  {characters.length === 0 ? (
                    <p className="text-[11px] text-neutral-500">No characters yet</p>
                  ) : (
                    characters.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={characterIds.includes(c.id)}
                          onChange={() =>
                            toggleIdInList(c.id, characterIds, setCharacterIds)
                          }
                        />
                        <span className="truncate">{c.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold mb-1.5">
                  Styles ({styleIds.length})
                </span>
                <div className="max-h-28 overflow-y-auto rounded-xl border border-black/10 dark:border-white/10 p-2 space-y-1">
                  {styles.length === 0 ? (
                    <p className="text-[11px] text-neutral-500">No styles yet</p>
                  ) : (
                    styles.map((st) => (
                      <label key={st.id} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={styleIds.includes(st.id)}
                          onChange={() => toggleIdInList(st.id, styleIds, setStyleIds)}
                        />
                        <span className="truncate">{st.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold mb-1.5">
                  Locations ({locationIds.length})
                </span>
                <div className="max-h-28 overflow-y-auto rounded-xl border border-black/10 dark:border-white/10 p-2 space-y-1">
                  {locations.length === 0 ? (
                    <p className="text-[11px] text-neutral-500">No locations yet</p>
                  ) : (
                    locations.map((loc) => (
                      <label key={loc.id} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={locationIds.includes(loc.id)}
                          onChange={() =>
                            toggleIdInList(loc.id, locationIds, setLocationIds)
                          }
                        />
                        <span className="truncate">{loc.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {/* Media Upload */}
              <div className="sm:col-span-3">
                <label htmlFor="shot-video-upload" className="block text-xs font-semibold mb-1">
                  Attach Generated Video (MP4 / MOV)
                </label>
                <input
                  id="shot-video-upload"
                  type="file"
                  accept="video/mp4,video/quicktime,video/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const asset = await uploadAssetFile(file, {
                        category: 'Generated videos',
                        projectId,
                      });
                      setAttachedAssetId(asset.id);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
                    }
                  }}
                  className="block w-full text-xs text-neutral-500 file:mr-2 file:rounded-lg file:border-0 file:bg-violet-600/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-violet-400"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="shot-thumb-upload" className="block text-xs font-semibold mb-1">
                  Shot Thumbnail Image
                </label>
                <input
                  id="shot-thumb-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const asset = await uploadAssetFile(file, {
                        category: 'Thumbnails',
                        projectId,
                      });
                      setThumbnailAssetId(asset.id);
                      setThumbnailUrl(undefined);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
                    }
                  }}
                  className="block w-full text-xs text-neutral-500 file:mr-2 file:rounded-lg file:border-0 file:bg-violet-600/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-violet-400"
                />
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="shot-notes" className="block text-xs font-semibold mb-1">
                  Production Notes
                </label>
                <input
                  id="shot-notes"
                  type="text"
                  value={shotNotes}
                  onChange={(e) => setShotNotes(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="shot-status-select" className="block text-xs font-semibold mb-1">
                  Status
                </label>
                <select
                  id="shot-status-select"
                  value={shotStatus}
                  onChange={(e) => setShotStatus(e.target.value as ShotStatus)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  {SHOT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShotModalOpen(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                {editingShot ? 'Save Shot' : 'Add Shot'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record New Take Modal */}
      {takeModalOpen && activeShot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record generation take"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setTakeModalOpen(false)}
        >
          <form
            onSubmit={handleSaveTake}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              Record Take for Shot {activeShot.shotNumber}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="take-label" className="block text-xs font-semibold mb-1">
                  Take Label
                </label>
                <input
                  id="take-label"
                  type="text"
                  required
                  value={takeLabel}
                  onChange={(e) => setTakeLabel(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="take-seed" className="block text-xs font-semibold mb-1">
                  Seed
                </label>
                <input
                  id="take-seed"
                  type="text"
                  value={takeSeed}
                  onChange={(e) => setTakeSeed(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="take-prompt" className="block text-xs font-semibold mb-1">
                  Take Prompt
                </label>
                <textarea
                  id="take-prompt"
                  rows={3}
                  required
                  value={takePrompt}
                  onChange={(e) => setTakePrompt(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="take-neg" className="block text-xs font-semibold mb-1">
                  Negative Prompt
                </label>
                <input
                  id="take-neg"
                  type="text"
                  value={takeNegPrompt}
                  onChange={(e) => setTakeNegPrompt(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
                />
              </div>

              <div>
                <label htmlFor="take-prov" className="block text-xs font-semibold mb-1">
                  Provider / Model
                </label>
                <input
                  id="take-prov"
                  type="text"
                  value={takeProvider}
                  onChange={(e) => setTakeProvider(e.target.value)}
                  placeholder="Runway, Kling, Sora..."
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="take-ver" className="block text-xs font-semibold mb-1">
                  Model Version
                </label>
                <input
                  id="take-ver"
                  type="text"
                  value={takeModelVersion}
                  onChange={(e) => setTakeModelVersion(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="take-set" className="block text-xs font-semibold mb-1">
                  Settings
                </label>
                <input
                  id="take-set"
                  type="text"
                  value={takeSettings}
                  onChange={(e) => setTakeSettings(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="take-cost" className="block text-xs font-semibold mb-1">
                    Cost
                  </label>
                  <input
                    id="take-cost"
                    type="number"
                    step="0.01"
                    min={0}
                    value={takeCost}
                    onChange={(e) => setTakeCost(Number(e.target.value))}
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="take-curr" className="block text-xs font-semibold mb-1">
                    Currency
                  </label>
                  <select
                    id="take-curr"
                    value={takeCurrency}
                    onChange={(e) => setTakeCurrency(e.target.value as CurrencyCode)}
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-2 py-2 text-sm"
                  >
                    {['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="take-video" className="block text-xs font-semibold mb-1">
                  Attach Video Clip
                </label>
                <input
                  id="take-video"
                  type="file"
                  accept="video/mp4,video/quicktime,video/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const asset = await uploadAssetFile(file, {
                        category: 'Generated videos',
                        projectId,
                      });
                      setTakeVideoAssetId(asset.id);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
                    }
                  }}
                  className="block w-full text-xs text-neutral-500 file:mr-2 file:rounded-lg file:border-0 file:bg-blue-600/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-400"
                />
              </div>
              <div>
                <label htmlFor="take-thumb" className="block text-xs font-semibold mb-1">
                  Attach Frame Still
                </label>
                <input
                  id="take-thumb"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const asset = await uploadAssetFile(file, {
                        category: 'Thumbnails',
                        projectId,
                      });
                      setTakeThumbAssetId(asset.id);
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
                    }
                  }}
                  className="block w-full text-xs text-neutral-500 file:mr-2 file:rounded-lg file:border-0 file:bg-blue-600/15 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="take-notes" className="block text-xs font-semibold mb-1">
                  Notes
                </label>
                <textarea
                  id="take-notes"
                  rows={2}
                  value={takeNotes}
                  onChange={(e) => setTakeNotes(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <label className="sm:col-span-2 flex items-center gap-2 text-xs text-neutral-500">
                <input
                  type="checkbox"
                  checked={alsoLogExpense}
                  onChange={(e) => setAlsoLogExpense(e.target.checked)}
                />
                <span>Also add cost (&gt; 0) to Cost Tracker ledger</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTakeModalOpen(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Save Take
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Media Preview Modal */}
      {previewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#191B21]"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-sm font-semibold text-white">
              <span>{previewUrl.title}</span>
              <button type="button" onClick={() => setPreviewUrl(null)} aria-label="Close preview">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <AssetMedia
                src={previewUrl.url}
                alt={previewUrl.title}
                kind={previewUrl.kind}
                controls
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
