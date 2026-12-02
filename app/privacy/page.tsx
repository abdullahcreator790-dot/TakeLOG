'use client';

import React from 'react';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';
import { useWorkspace } from '@/components/WorkspaceProvider';

export default function PrivacyPage() {
  const { settings, updateSettings, notify } = useWorkspace();

  const handleSaveConsent = async (personalized: boolean) => {
    await updateSettings({
      consent: {
        consentConfigured: true,
        allowNecessaryStorage: true,
        allowAdPersonalization: personalized,
        updatedAt: new Date().toISOString(),
      },
    });
    notify('Privacy preferences updated', 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6]">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-8">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-neutral-500">
            Last updated: November 2026
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">1. Local-first data ownership</h2>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            TAKELOG stores your projects, shots, prompts, characters, styles, locations,
            expense logs, and uploaded media files exclusively on your device using browser
            IndexedDB storage. We do not collect, transmit, inspect, or train on your prompts
            or media assets.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">2. Browser storage durability &amp; backups</h2>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            Because data resides inside your browser profile, clearing site data, using
            private/incognito browsing, or losing your device will erase local records.
            Export regular JSON workspace backups or project ZIP archives from the Settings
            and Project screens.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">3. Advertising &amp; consent readiness</h2>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            TAKELOG keeps the creative workspace free of advertisements. Optional public
            content placements remain inactive unless a publisher configures a valid Google
            AdSense publisher ID. If advertising is enabled by the site operator, Google and
            its partners may use cookies or local signals according to your consent choices.
          </p>
        </section>

        <section className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6">
          <h2 className="text-base font-bold">Privacy &amp; Consent Preferences</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Essential IndexedDB storage is required to persist your creative workspace locally.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleSaveConsent(false)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
                settings.consent.consentConfigured && !settings.consent.allowAdPersonalization
                  ? 'border-violet-500 bg-violet-600 text-white'
                  : 'border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              Essential Local Storage Only
            </button>
            <button
              type="button"
              onClick={() => handleSaveConsent(true)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
                settings.consent.consentConfigured && settings.consent.allowAdPersonalization
                  ? 'border-violet-500 bg-violet-600 text-white'
                  : 'border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              Allow Personalized Public-Page Ads (If Configured)
            </button>
          </div>
          {settings.consent.updatedAt && (
            <p className="mt-3 text-xs text-neutral-500">
              Saved preference: {new Date(settings.consent.updatedAt).toLocaleString()}
            </p>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
