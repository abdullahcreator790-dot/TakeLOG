'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, GripVertical } from 'lucide-react';
import { AssetMedia } from '@/components/AssetMedia';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { calculateTotalPlannedDuration, formatDuration } from '@/lib/logic';

function TimelineContent() {
  const searchParams = useSearchParams();
  const initialProject = searchParams.get('project');

  const {
    projects,
    shots,
    characters,
    locations,
    reorderProjectShots,
    resolveAssetUrl,
  } = useWorkspace();

  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProject || ''
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const activeProject =
    projects.find((p) => p.id === (selectedProjectId || initialProject)) || projects[0];
  const projectShots = useMemo(
    () =>
      activeProject
        ? shots
            .filter((s) => s.projectId === activeProject.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activeProject, shots]
  );

  const totalPlannedDuration = useMemo(
    () => calculateTotalPlannedDuration(projectShots),
    [projectShots]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Visual Production Timeline
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Sequence and reorder shots chronologically. This organizer calculates planned
            pacing and does not render or stitch video files.
          </p>
        </div>

        {projects.length > 0 && (
          <div className="flex items-center gap-3 shrink-0">
            <label htmlFor="timeline-project" className="text-xs font-semibold text-neutral-500">
              Project
            </label>
            <select
              id="timeline-project"
              value={activeProject?.id || ''}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] px-3.5 py-2 text-sm font-medium"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!activeProject ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">No projects available</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Create a project first to sequence shots on the visual timeline.
          </p>
          <Link
            href="/workspace/projects"
            className="mt-5 inline-flex rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to Projects
          </Link>
        </div>
      ) : (
        <>
          {/* Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] px-5 py-4">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <span className="text-xs text-neutral-500 block">Selected Project</span>
                <Link
                  href={`/workspace/projects/view?id=${activeProject.id}`}
                  className="font-bold hover:text-violet-500"
                >
                  {activeProject.title}
                </Link>
              </div>
              <div>
                <span className="text-xs text-neutral-500 block">Shot Count</span>
                <span className="font-[family-name:var(--font-mono)] font-bold tabular-nums">
                  {projectShots.length}
                </span>
              </div>
              <div>
                <span className="text-xs text-neutral-500 block">
                  Total Planned Duration
                </span>
                <span className="font-[family-name:var(--font-mono)] text-lg font-bold tabular-nums text-violet-500">
                  {formatDuration(totalPlannedDuration)} ({totalPlannedDuration}s)
                </span>
              </div>
            </div>

            <Link
              href={`/workspace/projects/view?id=${activeProject.id}`}
              className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
            >
              Open Project Shots
            </Link>
          </div>

          {/* Storyboard Timeline Grid */}
          {projectShots.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-10 text-center">
              <p className="text-sm font-medium">No shots added to {activeProject.title}</p>
              <Link
                href={`/workspace/projects/view?id=${activeProject.id}`}
                className="mt-3 inline-block text-xs font-semibold text-violet-500 hover:underline"
              >
                Add shots inside the Project Workspace
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {projectShots.map((shot, idx) => {
                const thumb = resolveAssetUrl(shot.thumbnailAssetId, shot.thumbnailUrl);
                const charNames = shot.characterIds
                  .map((id) => characters.find((c) => c.id === id)?.name)
                  .filter(Boolean);
                const locNames = shot.locationIds
                  .map((id) => locations.find((l) => l.id === id)?.name)
                  .filter(Boolean);

                return (
                  <article
                    key={shot.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null && dragIndex !== idx) {
                        reorderProjectShots(activeProject.id, dragIndex, idx);
                      }
                      setDragIndex(null);
                    }}
                    onDragEnd={() => setDragIndex(null)}
                    className={`flex flex-col justify-between rounded-2xl border bg-white dark:bg-[#191B21] overflow-hidden transition-colors ${
                      dragIndex === idx
                        ? 'border-violet-500 opacity-75'
                        : 'border-black/10 dark:border-white/[0.08]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-black/10 dark:border-white/[0.08] px-3.5 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-mono)] font-bold tabular-nums">
                          <GripVertical className="h-3.5 w-3.5 text-neutral-400 cursor-grab" />
                          <span>#{shot.shotNumber}</span>
                        </span>
                        <span className="font-[family-name:var(--font-mono)] text-neutral-500 tabular-nums">
                          {formatDuration(shot.startTimeSec)} – {formatDuration(shot.endTimeSec)}
                        </span>
                      </div>

                      <div className="aspect-video bg-[#101114]">
                        <AssetMedia src={thumb} alt={shot.title} />
                      </div>

                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-violet-500">{shot.status}</span>
                          <span className="font-[family-name:var(--font-mono)] text-neutral-500 tabular-nums">
                            {shot.plannedDurationSec}s
                          </span>
                        </div>
                        <Link
                          href={`/workspace/projects/view?id=${activeProject.id}&shot=${shot.id}`}
                          className="block text-sm font-bold hover:text-violet-500 truncate"
                        >
                          {shot.title}
                        </Link>
                        <div className="text-xs text-neutral-500 space-y-1">
                          <p className="truncate">
                            Character: {charNames.length > 0 ? charNames.join(', ') : 'None'}
                          </p>
                          <p className="truncate">
                            Location: {locNames.length > 0 ? locNames.join(', ') : 'None'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-black/10 dark:border-white/[0.08] px-3.5 py-2.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderProjectShots(activeProject.id, idx, idx - 1)}
                        aria-label={`Move Shot ${shot.shotNumber} earlier`}
                        className="inline-flex items-center gap-1 rounded-lg border border-black/10 dark:border-white/10 px-2.5 py-1 text-xs font-medium disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <ArrowLeft className="h-3 w-3" />
                        <span>Earlier</span>
                      </button>
                      <button
                        type="button"
                        disabled={idx === projectShots.length - 1}
                        onClick={() => reorderProjectShots(activeProject.id, idx, idx + 1)}
                        aria-label={`Move Shot ${shot.shotNumber} later`}
                        className="inline-flex items-center gap-1 rounded-lg border border-black/10 dark:border-white/10 px-2.5 py-1 text-xs font-medium disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span>Later</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function TimelinePage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Loading timeline...</div>}>
      <TimelineContent />
    </Suspense>
  );
}
