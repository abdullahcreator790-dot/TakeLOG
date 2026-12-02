'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { CurrencyCode, ThemeMode } from '@/lib/types';

export default function SettingsPage() {
  const {
    settings,
    hasSampleData,
    updateSettings,
    setTheme,
    setPreferredCurrency,
    downloadWorkspaceBackup,
    restoreWorkspaceBackup,
    importProjectArchive,
    loadSampleData,
    removeSampleData,
    clearAllData,
    notify,
  } = useWorkspace();

  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName);
  const [creatorName, setCreatorName] = useState(settings.creatorName);
  const [publisherId, setPublisherId] = useState(settings.adsense.publisherId);
  const [landingUnitId, setLandingUnitId] = useState(settings.adsense.landingUnitId);
  const [resourcesUnitId, setResourcesUnitId] = useState(settings.adsense.resourcesUnitId);
  const [articleUnitId, setArticleUnitId] = useState(settings.adsense.articleUnitId);

  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const jsonRestoreRef = useRef<HTMLInputElement | null>(null);
  const zipImportRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      workspaceName: workspaceName.trim() || 'My Studio',
      creatorName: creatorName.trim() || 'Creator',
    });
    notify('Workspace preferences saved', 'success');
  };

  const handleSaveAdSense = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      adsense: {
        publisherId: publisherId.trim(),
        landingUnitId: landingUnitId.trim(),
        resourcesUnitId: resourcesUnitId.trim(),
        articleUnitId: articleUnitId.trim(),
      },
    });
    notify('Monetization configuration saved', 'success');
  };

  const handleRestoreJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const report = await restoreWorkspaceBackup(file, restoreMode);
      setImportStatus(
        `Restored ${report.importedProjects} projects, ${report.importedShots} shots, ${report.importedPrompts} prompts, and ${report.importedExpenses} expense rows (${report.skippedDuplicates} duplicates skipped).`
      );
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Restore failed');
      notify(err instanceof Error ? err.message : 'Restore failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleImportZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await importProjectArchive(file);
      setImportStatus(
        `Imported "${res.project.title}" (${res.report.importedShots} shots, ${res.report.importedTakes} takes, ${res.report.importedAssets} media files).`
      );
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Project ZIP import failed');
      notify(err instanceof Error ? err.message : 'Project ZIP import failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
          Workspace Settings &amp; Data
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Configure local preferences, export/restore backups, manage sample data, and set public-site monetization IDs.
        </p>
      </div>

      {/* Local Storage Warning */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
        <div>
          <p className="font-semibold text-amber-300">Local-First Browser Storage Notice</p>
          <p className="mt-1 text-neutral-300">
            TAKELOG stores all projects, prompts, and media in your browser&apos;s IndexedDB.
            Clearing site data or losing this device will remove stored records. Export JSON
            backups or project ZIP archives regularly. No cloud synchronization is active.
          </p>
        </div>
      </div>

      {/* Studio Preferences */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 space-y-4"
      >
        <h2 className="text-base font-bold">Studio Preferences</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-ws-name" className="block text-xs font-semibold mb-1">
              Workspace Name
            </label>
            <input
              id="set-ws-name"
              type="text"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-creator" className="block text-xs font-semibold mb-1">
              Creator / Director Name
            </label>
            <input
              id="set-creator"
              type="text"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-theme" className="block text-xs font-semibold mb-1">
              Theme
            </label>
            <select
              id="set-theme"
              value={settings.theme}
              onChange={(e) => setTheme(e.target.value as ThemeMode)}
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
            >
              <option value="dark">Dark Mode (Default)</option>
              <option value="light">Light Mode</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-curr" className="block text-xs font-semibold mb-1">
              Preferred Currency
            </label>
            <select
              id="set-curr"
              value={settings.preferredCurrency}
              onChange={(e) => setPreferredCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
            >
              {['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
        >
          Save Studio Preferences
        </button>
      </form>

      {/* Backup & Restoration */}
      <section className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold">Backup &amp; Restoration</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Export full JSON metadata backups or import complete project .zip archives with media.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={downloadWorkspaceBackup}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <Download className="h-4 w-4" />
            <span>Export Full Workspace JSON</span>
          </button>

          <input
            ref={zipImportRef}
            type="file"
            accept=".zip,application/zip"
            onChange={handleImportZip}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => zipImportRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/15 px-4 py-2.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Upload className="h-4 w-4" />
            <span>Import Project ZIP</span>
          </button>
        </div>

        <div className="border-t border-black/10 dark:border-white/[0.08] pt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-semibold">JSON Restore Mode:</span>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                name="restore-mode"
                checked={restoreMode === 'merge'}
                onChange={() => setRestoreMode('merge')}
              />
              <span>Merge (skip duplicate IDs)</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                name="restore-mode"
                checked={restoreMode === 'replace'}
                onChange={() => setRestoreMode('replace')}
              />
              <span>Replace existing workspace</span>
            </label>
          </div>

          <input
            ref={jsonRestoreRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => jsonRestoreRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Upload className="h-4 w-4" />
            <span>Restore from JSON Backup</span>
          </button>

          {importStatus && (
            <p className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-300">
              {importStatus}
            </p>
          )}
        </div>
      </section>

      {/* Sample Data & Reset Controls */}
      <section className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 space-y-4">
        <h2 className="text-base font-bold">Sample Data &amp; Local Reset</h2>
        <div className="flex flex-wrap items-center gap-3">
          {!hasSampleData ? (
            <button
              type="button"
              onClick={loadSampleData}
              className="inline-flex items-center gap-2 rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Load Sample Demonstration Project</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={removeSampleData}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove Sample Data Only</span>
            </button>
          )}

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete All Local Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await clearAllData();
                  setConfirmClear(false);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                Confirm Erase All Browser Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-3 py-2 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Monetization Readiness (Google AdSense Config) */}
      <form
        onSubmit={handleSaveAdSense}
        className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold">Public Site Monetization Configuration</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Optional Google AdSense publisher and ad-unit IDs for public landing and guide pages.
            Ad containers stay completely hidden when left blank or unconfigured, and never appear inside workspace screens.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ads-pub" className="block text-xs font-semibold mb-1">
              AdSense Publisher ID
            </label>
            <input
              id="ads-pub"
              type="text"
              value={publisherId}
              onChange={(e) => setPublisherId(e.target.value)}
              placeholder="ca-pub-XXXXXXXXXXXXXXXX"
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
          <div>
            <label htmlFor="ads-landing" className="block text-xs font-semibold mb-1">
              Landing Page Ad Unit ID
            </label>
            <input
              id="ads-landing"
              type="text"
              value={landingUnitId}
              onChange={(e) => setLandingUnitId(e.target.value)}
              placeholder="1234567890"
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
          <div>
            <label htmlFor="ads-res" className="block text-xs font-semibold mb-1">
              Resources Index Ad Unit ID
            </label>
            <input
              id="ads-res"
              type="text"
              value={resourcesUnitId}
              onChange={(e) => setResourcesUnitId(e.target.value)}
              placeholder="1234567890"
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
          <div>
            <label htmlFor="ads-art" className="block text-xs font-semibold mb-1">
              Guides Footer Ad Unit ID
            </label>
            <input
              id="ads-art"
              type="text"
              value={articleUnitId}
              onChange={(e) => setArticleUnitId(e.target.value)}
              placeholder="1234567890"
              className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 font-[family-name:var(--font-mono)] text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
        >
          Save AdSense Configuration
        </button>
      </form>
    </div>
  );
}
