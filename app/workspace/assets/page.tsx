'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileAudio,
  FileText,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AssetMedia } from '@/components/AssetMedia';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatBytes } from '@/lib/logic';
import type { AssetCategory, AssetRecord } from '@/lib/types';

const ASSET_CATEGORIES: Array<AssetCategory | 'All'> = [
  'All',
  'Character references',
  'Location references',
  'Style references',
  'Generated videos',
  'Thumbnails',
  'Audio',
  'Miscellaneous',
];

export default function AssetsPage() {
  const {
    assetsMeta,
    projects,
    storageQuota,
    uploadAssetFile,
    deleteAsset,
    downloadAsset,
    resolveAssetUrl,
    notify,
  } = useWorkspace();

  const [categoryFilter, setCategoryFilter] = useState<AssetCategory | 'All'>('All');
  const [uploadCategory, setUploadCategory] = useState<AssetCategory>('Miscellaneous');
  const [uploadProjectId, setUploadProjectId] = useState('');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);
  const [previewAsset, setPreviewAsset] = useState<AssetRecord | null>(null);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      try {
        await uploadAssetFile(file, {
          category: uploadCategory,
          projectId: uploadProjectId || undefined,
        });
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Upload failed', 'error');
      }
    }
    e.target.value = '';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assetsMeta.filter((a) => {
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.filename.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [assetsMeta, categoryFilter, search]);

  const totalAssetBytes = useMemo(
    () => assetsMeta.reduce((sum, a) => sum + (a.size || 0), 0),
    [assetsMeta]
  );

  const isQuotaWarning =
    storageQuota.supported && storageQuota.percentUsed >= 75;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Asset Vault
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Central IndexedDB media vault for JPG, PNG, WEBP, MP4, MOV, MP3, WAV, and production documents.
          </p>
        </div>
      </div>

      {/* Storage Usage & Upload Bar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Browser Storage Usage</h2>
            <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-neutral-500">
              {assetsMeta.length} files · {formatBytes(totalAssetBytes)} indexed
            </span>
          </div>

          {storageQuota.supported ? (
            <>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className={`h-full transition-all ${
                    isQuotaWarning ? 'bg-amber-500' : 'bg-violet-600'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, storageQuota.percentUsed))}%` }}
                />
              </div>
              <p className="font-[family-name:var(--font-mono)] text-xs text-neutral-500 tabular-nums">
                {formatBytes(storageQuota.usageBytes)} used of{' '}
                {formatBytes(storageQuota.quotaBytes)} browser quota ({storageQuota.percentUsed}%)
              </p>
            </>
          ) : (
            <p className="text-xs text-neutral-500">
              Storage quota reporting unavailable in this browser; IndexedDB persistence active.
            </p>
          )}

          {isQuotaWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Browser storage is above 75% capacity. Export project ZIPs and clear unused takes to avoid quota errors.
              </span>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5 space-y-3">
          <h2 className="text-sm font-bold">Upload Media Assets</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              aria-label="Upload category"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as AssetCategory)}
              className="rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-xs font-medium"
            >
              {ASSET_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Associate project"
              value={uploadProjectId}
              onChange={(e) => setUploadProjectId(e.target.value)}
              className="rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-xs font-medium"
            >
              <option value="">No specific project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500">
              <Upload className="h-3.5 w-3.5" />
              <span>Choose Files</span>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.mp3,.wav,.pdf,.txt,.md,.json,image/*,video/*,audio/*"
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>
          </div>
          <p className="text-xs text-neutral-500">
            Files stay strictly inside local browser IndexedDB storage.
          </p>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-1">
          {ASSET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === cat
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename or tag..."
            className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] pl-9 pr-3.5 py-2 text-sm outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Asset Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">Asset vault is empty</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Upload reference photos, generated MP4/MOV clips, or audio tracks to store them locally.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.slice(0, visibleCount).map((asset) => {
              const url = resolveAssetUrl(asset.id, asset.sampleUrl);
              const isImage = asset.mimeType.startsWith('image/');
              const isVideo = asset.mimeType.startsWith('video/');
              const isAudio = asset.mimeType.startsWith('audio/');
              const projName = projects.find((p) => p.id === asset.projectId)?.title;

              return (
                <article
                  key={asset.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="block w-full aspect-video bg-[#101114] text-left"
                    >
                      {isImage || isVideo ? (
                        <AssetMedia
                          src={url}
                          alt={asset.filename}
                          kind={isVideo ? 'video' : 'image'}
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-neutral-400">
                          {isAudio ? (
                            <FileAudio className="h-7 w-7" />
                          ) : (
                            <FileText className="h-7 w-7" />
                          )}
                          <span className="text-xs font-mono">{asset.mimeType}</span>
                        </div>
                      )}
                    </button>

                    <div className="p-4">
                      <p className="text-[11px] font-medium text-violet-500">{asset.category}</p>
                      <h2 className="mt-0.5 text-sm font-bold truncate" title={asset.filename}>
                        {asset.filename}
                      </h2>
                      <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-neutral-500 tabular-nums">
                        {formatBytes(asset.size)} ·{' '}
                        {new Date(asset.uploadDate).toLocaleDateString()}
                      </p>
                      {projName && (
                        <p className="mt-1 text-xs text-neutral-500 truncate">
                          Project: {projName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-black/10 dark:border-white/[0.08] px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="text-xs font-semibold text-violet-500 hover:underline"
                    >
                      Preview
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => downloadAsset(asset)}
                        aria-label={`Download ${asset.filename}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAsset(asset.id)}
                        aria-label={`Delete ${asset.filename}`}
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

          {filtered.length > visibleCount && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 24)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-5 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
              >
                Load More ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {/* Preview Modal */}
      {previewAsset && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#191B21] text-white"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold">{previewAsset.filename}</h3>
                <p className="text-xs text-neutral-400">
                  {previewAsset.category} · {formatBytes(previewAsset.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                aria-label="Close asset preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">
              {previewAsset.mimeType.startsWith('audio/') ? (
                <audio
                  controls
                  src={resolveAssetUrl(previewAsset.id, previewAsset.sampleUrl)}
                  className="w-full"
                />
              ) : previewAsset.mimeType.startsWith('video/') ? (
                <div className="aspect-video bg-black rounded-xl overflow-hidden">
                  <AssetMedia
                    src={resolveAssetUrl(previewAsset.id, previewAsset.sampleUrl)}
                    alt={previewAsset.filename}
                    kind="video"
                    controls
                  />
                </div>
              ) : previewAsset.mimeType.startsWith('image/') ? (
                <div className="max-h-[65vh] overflow-hidden rounded-xl bg-black flex items-center justify-center">
                  <AssetMedia
                    src={resolveAssetUrl(previewAsset.id, previewAsset.sampleUrl)}
                    alt={previewAsset.filename}
                    className="max-h-[65vh] w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 p-6 text-center text-sm text-neutral-300">
                  Preview unavailable for {previewAsset.mimeType}. Use Download to open locally.
                </div>
              )}
              <div className="mt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => downloadAsset(previewAsset)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
