'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { AssetMedia } from '@/components/AssetMedia';
import { useWorkspace } from '@/components/WorkspaceProvider';
import type { CharacterProfile } from '@/lib/types';

export default function CharactersPage() {
  const {
    characters,
    saveCharacter,
    deleteCharacter,
    uploadAssetFile,
    resolveAssetUrl,
    notify,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CharacterProfile | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [physicalAppearance, setPhysicalAppearance] = useState('');
  const [clothingAndAccessories, setClothingAndAccessories] = useState('');
  const [hairAndDetails, setHairAndDetails] = useState('');
  const [personality, setPersonality] = useState('');
  const [voiceDescription, setVoiceDescription] = useState('');
  const [bodyLanguage, setBodyLanguage] = useState('');
  const [consistencyInstructions, setConsistencyInstructions] = useState('');
  const [neverChangeRules, setNeverChangeRules] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [referenceAssetIds, setReferenceAssetIds] = useState<string[]>([]);
  const [referenceUrls, setReferenceUrls] = useState<string[]>([]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setAgeRange('');
    setPhysicalAppearance('');
    setClothingAndAccessories('');
    setHairAndDetails('');
    setPersonality('');
    setVoiceDescription('');
    setBodyLanguage('');
    setConsistencyInstructions('');
    setNeverChangeRules('');
    setNotes('');
    setTagsInput('');
    setReferenceAssetIds([]);
    setReferenceUrls([]);
    setModalOpen(true);
  };

  const openEdit = (c: CharacterProfile) => {
    setEditing(c);
    setName(c.name);
    setAgeRange(c.ageRange);
    setPhysicalAppearance(c.physicalAppearance);
    setClothingAndAccessories(c.clothingAndAccessories);
    setHairAndDetails(c.hairAndDetails);
    setPersonality(c.personality);
    setVoiceDescription(c.voiceDescription);
    setBodyLanguage(c.bodyLanguage);
    setConsistencyInstructions(c.consistencyInstructions);
    setNeverChangeRules(c.neverChangeRules);
    setNotes(c.notes);
    setTagsInput(c.tags.join(', '));
    setReferenceAssetIds(c.referenceAssetIds);
    setReferenceUrls(c.referenceUrls);
    setModalOpen(true);
  };

  const handleUploadReferences = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      try {
        const asset = await uploadAssetFile(file, {
          category: 'Character references',
          tags: name ? [name] : [],
        });
        setReferenceAssetIds((prev) => [...prev, asset.id]);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Upload failed', 'error');
      }
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await saveCharacter({
      id: editing?.id,
      name: name.trim(),
      ageRange: ageRange.trim(),
      physicalAppearance: physicalAppearance.trim(),
      clothingAndAccessories: clothingAndAccessories.trim(),
      hairAndDetails: hairAndDetails.trim(),
      personality: personality.trim(),
      voiceDescription: voiceDescription.trim(),
      bodyLanguage: bodyLanguage.trim(),
      consistencyInstructions: consistencyInstructions.trim(),
      neverChangeRules: neverChangeRules.trim(),
      notes: notes.trim(),
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      referenceAssetIds,
      referenceUrls,
      isSample: editing?.isSample,
    });
    setModalOpen(false);
  };

  const handleCopyDescription = async (c: CharacterProfile) => {
    const formatted = [
      `Character: ${c.name}${c.ageRange ? ` (${c.ageRange})` : ''}`,
      c.physicalAppearance && `Appearance: ${c.physicalAppearance}`,
      c.hairAndDetails && `Hair & Details: ${c.hairAndDetails}`,
      c.clothingAndAccessories && `Wardrobe: ${c.clothingAndAccessories}`,
      c.bodyLanguage && `Body Language: ${c.bodyLanguage}`,
      c.consistencyInstructions && `Consistency: ${c.consistencyInstructions}`,
      c.neverChangeRules && `Must Never Change: ${c.neverChangeRules}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedId(c.id);
      notify(`Copied description for ${c.name}`, 'success');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      notify('Clipboard unavailable', 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return characters;
    return characters.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.physicalAppearance.toLowerCase().includes(q) ||
        c.clothingAndAccessories.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [characters, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Character Locker
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Reusable character profiles, multiple reference portraits, and immutable continuity rules.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>New Character</span>
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search characters..."
          className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] pl-9 pr-3.5 py-2 text-sm outline-none focus:border-violet-500"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">No character profiles yet</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Build a reusable character sheet with reference portraits and never-change visual anchors.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filtered.map((c) => {
            const images = [
              ...c.referenceAssetIds.map((id) => resolveAssetUrl(id)).filter(Boolean),
              ...c.referenceUrls,
            ] as string[];

            return (
              <article
                key={c.id}
                className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="w-full sm:w-32 aspect-[3/4] shrink-0 overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
                      <AssetMedia src={images[0]} alt={c.name} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
                            {c.name}
                          </h2>
                          <p className="text-xs text-neutral-500">
                            Age Range: {c.ageRange || 'Unspecified'} · {images.length} reference image
                            {images.length === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                        {c.physicalAppearance || 'No physical appearance notes.'}
                      </p>
                      {c.clothingAndAccessories && (
                        <p className="text-xs text-neutral-500">
                          <strong className="text-neutral-400">Wardrobe:</strong>{' '}
                          {c.clothingAndAccessories}
                        </p>
                      )}
                      {c.hairAndDetails && (
                        <p className="text-xs text-neutral-500">
                          <strong className="text-neutral-400">Hair &amp; Details:</strong>{' '}
                          {c.hairAndDetails}
                        </p>
                      )}
                    </div>
                  </div>

                  {images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {images.map((src, i) => (
                        <div
                          key={`${c.id}_ref_${i}`}
                          className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-black/10 dark:border-white/10"
                        >
                          <AssetMedia src={src} alt={`${c.name} reference ${i + 1}`} />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 border-t border-black/10 dark:border-white/[0.08] pt-3 text-xs">
                    <div>
                      <span className="font-semibold text-neutral-500">Personality &amp; Voice</span>
                      <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">
                        {[c.personality, c.voiceDescription].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-500">Body Language</span>
                      <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">
                        {c.bodyLanguage || '—'}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-500">Consistency Instructions</span>
                      <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">
                        {c.consistencyInstructions || '—'}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-500">Must Never Change</span>
                      <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">
                        {c.neverChangeRules || '—'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 dark:border-white/[0.08] pt-3">
                  <button
                    type="button"
                    onClick={() => handleCopyDescription(c)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                  >
                    {copiedId === c.id ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedId === c.id ? 'Copied Description' : 'Copy Character Description'}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex items-center gap-1 rounded-xl border border-black/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCharacter(c.id)}
                      aria-label={`Delete ${c.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-black/15 dark:border-white/15 text-red-400 hover:bg-red-500/10"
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

      {/* Character Modal */}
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
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
                {editing ? `Edit ${editing.name}` : 'Create Character Profile'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close character modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="char-name" className="block text-xs font-semibold mb-1">
                  Character Name
                </label>
                <input
                  id="char-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="char-age" className="block text-xs font-semibold mb-1">
                  Age Range (creative attribute)
                </label>
                <input
                  id="char-age"
                  type="text"
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                  placeholder="e.g., Early 30s"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="char-phys" className="block text-xs font-semibold mb-1">
                  Physical Appearance Description
                </label>
                <textarea
                  id="char-phys"
                  rows={2}
                  value={physicalAppearance}
                  onChange={(e) => setPhysicalAppearance(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="char-cloth" className="block text-xs font-semibold mb-1">
                  Clothing &amp; Accessories
                </label>
                <textarea
                  id="char-cloth"
                  rows={2}
                  value={clothingAndAccessories}
                  onChange={(e) => setClothingAndAccessories(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="char-hair" className="block text-xs font-semibold mb-1">
                  Hair &amp; Distinctive Visual Details
                </label>
                <textarea
                  id="char-hair"
                  rows={2}
                  value={hairAndDetails}
                  onChange={(e) => setHairAndDetails(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="char-pers" className="block text-xs font-semibold mb-1">
                  Personality
                </label>
                <input
                  id="char-pers"
                  type="text"
                  value={personality}
                  onChange={(e) => setPersonality(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="char-voice" className="block text-xs font-semibold mb-1">
                  Voice Description
                </label>
                <input
                  id="char-voice"
                  type="text"
                  value={voiceDescription}
                  onChange={(e) => setVoiceDescription(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="char-body" className="block text-xs font-semibold mb-1">
                  Body Language
                </label>
                <input
                  id="char-body"
                  type="text"
                  value={bodyLanguage}
                  onChange={(e) => setBodyLanguage(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="char-cons" className="block text-xs font-semibold mb-1">
                  Consistency Instructions
                </label>
                <textarea
                  id="char-cons"
                  rows={2}
                  value={consistencyInstructions}
                  onChange={(e) => setConsistencyInstructions(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="char-never" className="block text-xs font-semibold mb-1">
                  Things That Must Never Change
                </label>
                <textarea
                  id="char-never"
                  rows={2}
                  value={neverChangeRules}
                  onChange={(e) => setNeverChangeRules(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="char-refs" className="block text-xs font-semibold mb-1.5">
                  Upload Reference Images (Multiple Allowed)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-500/40 bg-violet-500/5 px-4 py-2 text-xs font-semibold text-violet-400 hover:bg-violet-500/10">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Select Reference Images</span>
                  <input
                    id="char-refs"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadReferences}
                    className="hidden"
                  />
                </label>
                {(referenceAssetIds.length > 0 || referenceUrls.length > 0) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {referenceAssetIds.map((aid) => (
                      <div key={aid} className="relative h-16 w-16 overflow-hidden rounded-lg border border-white/15">
                        <AssetMedia src={resolveAssetUrl(aid)} alt="Reference" />
                        <button
                          type="button"
                          onClick={() =>
                            setReferenceAssetIds((prev) => prev.filter((x) => x !== aid))
                          }
                          aria-label="Remove reference image"
                          className="absolute right-0.5 top-0.5 rounded bg-black/70 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {referenceUrls.map((url) => (
                      <div key={url} className="relative h-16 w-16 overflow-hidden rounded-lg border border-white/15">
                        <AssetMedia src={url} alt="Sample Reference" />
                        <button
                          type="button"
                          onClick={() =>
                            setReferenceUrls((prev) => prev.filter((x) => x !== url))
                          }
                          aria-label="Remove reference image"
                          className="absolute right-0.5 top-0.5 rounded bg-black/70 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="char-tags" className="block text-xs font-semibold mb-1">
                  Tags
                </label>
                <input
                  id="char-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="char-notes" className="block text-xs font-semibold mb-1">
                  Additional Notes
                </label>
                <input
                  id="char-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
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
                Save Character
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
