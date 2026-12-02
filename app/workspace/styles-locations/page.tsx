'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Edit3, Plus, Trash2, Upload } from 'lucide-react';
import { AssetMedia } from '@/components/AssetMedia';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { LocationRecord, StyleRecord } from '@/lib/types';

function StylesLocationsContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'locations' ? 'locations' : 'styles';

  const {
    styles,
    locations,
    projects,
    saveStyle,
    deleteStyle,
    saveLocation,
    deleteLocation,
    uploadAssetFile,
    resolveAssetUrl,
    notify,
  } = useWorkspace();

  const [tab, setTab] = useState<'styles' | 'locations'>(initialTab);

  // Style modal state
  const [styleModalOpen, setStyleModalOpen] = useState(false);
  const [editingStyle, setEditingStyle] = useState<StyleRecord | null>(null);
  const [stName, setStName] = useState('');
  const [stVisualDesc, setStVisualDesc] = useState('');
  const [stPalette, setStPalette] = useState('');
  const [stLighting, setStLighting] = useState('');
  const [stCamera, setStCamera] = useState('');
  const [stRendering, setStRendering] = useState('');
  const [stTexture, setStTexture] = useState('');
  const [stConsistency, setStConsistency] = useState('');
  const [stRefAssetIds, setStRefAssetIds] = useState<string[]>([]);
  const [stRefUrls, setStRefUrls] = useState<string[]>([]);
  const [stLinkedProjects, setStLinkedProjects] = useState<string[]>([]);

  // Location modal state
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [editingLoc, setEditingLoc] = useState<LocationRecord | null>(null);
  const [locName, setLocName] = useState('');
  const [locEnvDesc, setLocEnvDesc] = useState('');
  const [locSettingType, setLocSettingType] = useState<
    'Interior' | 'Exterior' | 'Interior/Exterior'
  >('Exterior');
  const [locLighting, setLocLighting] = useState('');
  const [locBackground, setLocBackground] = useState('');
  const [locWeather, setLocWeather] = useState('');
  const [locPerspective, setLocPerspective] = useState('');
  const [locContinuity, setLocContinuity] = useState('');
  const [locRefAssetIds, setLocRefAssetIds] = useState<string[]>([]);
  const [locRefUrls, setLocRefUrls] = useState<string[]>([]);
  const [locLinkedProjects, setLocLinkedProjects] = useState<string[]>([]);

  const openStyleModal = (st?: StyleRecord) => {
    setEditingStyle(st || null);
    setStName(st?.name || '');
    setStVisualDesc(st?.visualDescription || '');
    setStPalette(st?.colorPalette || '');
    setStLighting(st?.lighting || '');
    setStCamera(st?.cameraPreferences || '');
    setStRendering(st?.renderingStyle || '');
    setStTexture(st?.texture || '');
    setStConsistency(st?.consistencyInstructions || '');
    setStRefAssetIds(st?.referenceAssetIds || []);
    setStRefUrls(st?.referenceUrls || []);
    setStLinkedProjects(st?.linkedProjectIds || []);
    setStyleModalOpen(true);
  };

  const openLocModal = (loc?: LocationRecord) => {
    setEditingLoc(loc || null);
    setLocName(loc?.name || '');
    setLocEnvDesc(loc?.environmentDescription || '');
    setLocSettingType(loc?.settingType || 'Exterior');
    setLocLighting(loc?.lightingConditions || '');
    setLocBackground(loc?.backgroundDetails || '');
    setLocWeather(loc?.weather || '');
    setLocPerspective(loc?.cameraPerspective || '');
    setLocContinuity(loc?.continuityRules || '');
    setLocRefAssetIds(loc?.referenceAssetIds || []);
    setLocRefUrls(loc?.referenceUrls || []);
    setLocLinkedProjects(loc?.linkedProjectIds || []);
    setLocModalOpen(true);
  };

  const handleSaveStyle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stName.trim()) return;
    await saveStyle({
      id: editingStyle?.id,
      name: stName.trim(),
      visualDescription: stVisualDesc.trim(),
      colorPalette: stPalette.trim(),
      lighting: stLighting.trim(),
      cameraPreferences: stCamera.trim(),
      renderingStyle: stRendering.trim(),
      texture: stTexture.trim(),
      consistencyInstructions: stConsistency.trim(),
      referenceAssetIds: stRefAssetIds,
      referenceUrls: stRefUrls,
      linkedProjectIds: stLinkedProjects,
      isSample: editingStyle?.isSample,
    });
    setStyleModalOpen(false);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locName.trim()) return;
    await saveLocation({
      id: editingLoc?.id,
      name: locName.trim(),
      environmentDescription: locEnvDesc.trim(),
      settingType: locSettingType,
      lightingConditions: locLighting.trim(),
      backgroundDetails: locBackground.trim(),
      weather: locWeather.trim(),
      cameraPerspective: locPerspective.trim(),
      continuityRules: locContinuity.trim(),
      referenceAssetIds: locRefAssetIds,
      referenceUrls: locRefUrls,
      linkedProjectIds: locLinkedProjects,
      isSample: editingLoc?.isSample,
    });
    setLocModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Styles &amp; Locations
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Reusable visual aesthetics and environment continuity bibles linkable to projects and shots.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (tab === 'styles' ? openStyleModal() : openLocModal())}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>{tab === 'styles' ? 'New Style' : 'New Location'}</span>
        </button>
      </div>

      {/* Segmented Switch */}
      <div className="inline-flex rounded-xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-1">
        <button
          type="button"
          onClick={() => setTab('styles')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'styles'
              ? 'bg-violet-600 text-white'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          Style Library ({styles.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('locations')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'locations'
              ? 'bg-violet-600 text-white'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          Location Library ({locations.length})
        </button>
      </div>

      {tab === 'styles' ? (
        styles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
            <h2 className="text-base font-bold">No visual styles saved yet</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Capture color palettes, lighting direction, camera lenses, and textures.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {styles.map((st) => {
              const cover =
                resolveAssetUrl(st.referenceAssetIds[0], st.referenceUrls[0]) || '';
              return (
                <article
                  key={st.id}
                  className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/7] bg-[#101114]">
                      <AssetMedia src={cover} alt={st.name} />
                    </div>
                    <div className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-lg font-bold">{st.name}</h2>
                          <p className="text-xs text-neutral-500">
                            {st.renderingStyle || 'Visual Style'} · {st.linkedProjectIds.length}{' '}
                            linked projects
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => openStyleModal(st)}
                            aria-label={`Edit ${st.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 dark:border-white/10"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteStyle(st.id)}
                            aria-label={`Delete ${st.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 dark:border-white/10 text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                        {st.visualDescription}
                      </p>
                      <div className="grid grid-cols-2 gap-2 border-t border-black/10 dark:border-white/[0.08] pt-3 text-xs text-neutral-500">
                        <p>
                          <strong className="text-neutral-400">Palette:</strong>{' '}
                          {st.colorPalette || '—'}
                        </p>
                        <p>
                          <strong className="text-neutral-400">Lighting:</strong>{' '}
                          {st.lighting || '—'}
                        </p>
                        <p>
                          <strong className="text-neutral-400">Camera:</strong>{' '}
                          {st.cameraPreferences || '—'}
                        </p>
                        <p>
                          <strong className="text-neutral-400">Texture:</strong>{' '}
                          {st.texture || '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : locations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">No locations saved yet</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Save interior and exterior settings with lighting, weather, and continuity rules.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {locations.map((loc) => {
            const cover =
              resolveAssetUrl(loc.referenceAssetIds[0], loc.referenceUrls[0]) || '';
            return (
              <article
                key={loc.id}
                className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/7] bg-[#101114]">
                    <AssetMedia src={cover} alt={loc.name} />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold">{loc.name}</h2>
                        <p className="text-xs text-neutral-500">
                          {loc.settingType} · {loc.weather || 'Standard weather'} ·{' '}
                          {loc.linkedProjectIds.length} linked projects
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => openLocModal(loc)}
                          aria-label={`Edit ${loc.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 dark:border-white/10"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLocation(loc.id)}
                          aria-label={`Delete ${loc.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 dark:border-white/10 text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {loc.environmentDescription}
                    </p>
                    <div className="grid grid-cols-2 gap-2 border-t border-black/10 dark:border-white/[0.08] pt-3 text-xs text-neutral-500">
                      <p>
                        <strong className="text-neutral-400">Lighting:</strong>{' '}
                        {loc.lightingConditions || '—'}
                      </p>
                      <p>
                        <strong className="text-neutral-400">Perspective:</strong>{' '}
                        {loc.cameraPerspective || '—'}
                      </p>
                      <p className="col-span-2">
                        <strong className="text-neutral-400">Continuity Rules:</strong>{' '}
                        {loc.continuityRules || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Style Modal */}
      {styleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setStyleModalOpen(false)}
        >
          <form
            onSubmit={handleSaveStyle}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-white dark:bg-[#191B21] p-6 space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              {editingStyle ? `Edit ${editingStyle.name}` : 'New Visual Style'}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="st-name" className="block text-xs font-semibold mb-1">
                  Style Name
                </label>
                <input
                  id="st-name"
                  type="text"
                  required
                  value={stName}
                  onChange={(e) => setStName(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="st-desc" className="block text-xs font-semibold mb-1">
                  Visual Description
                </label>
                <textarea
                  id="st-desc"
                  rows={2}
                  value={stVisualDesc}
                  onChange={(e) => setStVisualDesc(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="st-pal" className="block text-xs font-semibold mb-1">
                  Color Palette
                </label>
                <input
                  id="st-pal"
                  type="text"
                  value={stPalette}
                  onChange={(e) => setStPalette(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="st-light" className="block text-xs font-semibold mb-1">
                  Lighting
                </label>
                <input
                  id="st-light"
                  type="text"
                  value={stLighting}
                  onChange={(e) => setStLighting(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="st-cam" className="block text-xs font-semibold mb-1">
                  Camera Preferences
                </label>
                <input
                  id="st-cam"
                  type="text"
                  value={stCamera}
                  onChange={(e) => setStCamera(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="st-ren" className="block text-xs font-semibold mb-1">
                  Rendering Style
                </label>
                <input
                  id="st-ren"
                  type="text"
                  value={stRendering}
                  onChange={(e) => setStRendering(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="st-tex" className="block text-xs font-semibold mb-1">
                  Texture
                </label>
                <input
                  id="st-tex"
                  type="text"
                  value={stTexture}
                  onChange={(e) => setStTexture(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="st-cons" className="block text-xs font-semibold mb-1">
                  Consistency Instructions
                </label>
                <input
                  id="st-cons"
                  type="text"
                  value={stConsistency}
                  onChange={(e) => setStConsistency(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-500/40 bg-violet-500/5 px-4 py-2 text-xs font-semibold text-violet-400">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Style Reference Image</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      for (const f of files) {
                        try {
                          const asset = await uploadAssetFile(f, { category: 'Style references' });
                          setStRefAssetIds((prev) => [...prev, asset.id]);
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Upload failed', 'error');
                        }
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {projects.length > 0 && (
                <div className="sm:col-span-2">
                  <span className="block text-xs font-semibold mb-1">Link to Projects</span>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {projects.map((pr) => (
                      <label key={pr.id} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={stLinkedProjects.includes(pr.id)}
                          onChange={() =>
                            setStLinkedProjects((prev) =>
                              prev.includes(pr.id)
                                ? prev.filter((x) => x !== pr.id)
                                : [...prev, pr.id]
                            )
                          }
                        />
                        <span>{pr.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStyleModalOpen(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white"
              >
                Save Style
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Location Modal */}
      {locModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setLocModalOpen(false)}
        >
          <form
            onSubmit={handleSaveLocation}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-white dark:bg-[#191B21] p-6 space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              {editingLoc ? `Edit ${editingLoc.name}` : 'New Location'}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="loc-name" className="block text-xs font-semibold mb-1">
                  Location Name
                </label>
                <input
                  id="loc-name"
                  type="text"
                  required
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="loc-type" className="block text-xs font-semibold mb-1">
                  Interior / Exterior
                </label>
                <select
                  id="loc-type"
                  value={locSettingType}
                  onChange={(e) =>
                    setLocSettingType(
                      e.target.value as 'Interior' | 'Exterior' | 'Interior/Exterior'
                    )
                  }
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  <option value="Interior">Interior</option>
                  <option value="Exterior">Exterior</option>
                  <option value="Interior/Exterior">Interior/Exterior</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="loc-desc" className="block text-xs font-semibold mb-1">
                  Environment Description
                </label>
                <textarea
                  id="loc-desc"
                  rows={2}
                  value={locEnvDesc}
                  onChange={(e) => setLocEnvDesc(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="loc-light" className="block text-xs font-semibold mb-1">
                  Lighting Conditions
                </label>
                <input
                  id="loc-light"
                  type="text"
                  value={locLighting}
                  onChange={(e) => setLocLighting(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="loc-weather" className="block text-xs font-semibold mb-1">
                  Weather
                </label>
                <input
                  id="loc-weather"
                  type="text"
                  value={locWeather}
                  onChange={(e) => setLocWeather(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="loc-bg" className="block text-xs font-semibold mb-1">
                  Background Details
                </label>
                <input
                  id="loc-bg"
                  type="text"
                  value={locBackground}
                  onChange={(e) => setLocBackground(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="loc-cam" className="block text-xs font-semibold mb-1">
                  Camera Perspective
                </label>
                <input
                  id="loc-cam"
                  type="text"
                  value={locPerspective}
                  onChange={(e) => setLocPerspective(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="loc-cont" className="block text-xs font-semibold mb-1">
                  Continuity Rules
                </label>
                <textarea
                  id="loc-cont"
                  rows={2}
                  value={locContinuity}
                  onChange={(e) => setLocContinuity(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-500/40 bg-violet-500/5 px-4 py-2 text-xs font-semibold text-violet-400">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Location Reference Image</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      for (const f of files) {
                        try {
                          const asset = await uploadAssetFile(f, {
                            category: 'Location references',
                          });
                          setLocRefAssetIds((prev) => [...prev, asset.id]);
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Upload failed', 'error');
                        }
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
              {projects.length > 0 && (
                <div className="sm:col-span-2">
                  <span className="block text-xs font-semibold mb-1">Link to Projects</span>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {projects.map((pr) => (
                      <label key={pr.id} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={locLinkedProjects.includes(pr.id)}
                          onChange={() =>
                            setLocLinkedProjects((prev) =>
                              prev.includes(pr.id)
                                ? prev.filter((x) => x !== pr.id)
                                : [...prev, pr.id]
                            )
                          }
                        />
                        <span>{pr.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLocModalOpen(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white"
              >
                Save Location
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function StylesLocationsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm">Loading Styles &amp; Locations...</div>
      }
    >
      <StylesLocationsContent />
    </Suspense>
  );
}
