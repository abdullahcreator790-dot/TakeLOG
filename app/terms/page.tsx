import React from 'react';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6]">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-8">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
            Terms of Service
          </h1>
          <p className="mt-2 text-xs text-neutral-500">
            Last updated: November 2026
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">1. Service scope</h2>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            TAKELOG is a client-side production organization utility for managing video
            projects, shots, prompts, characters, references, takes, and manual cost logs.
            It does not provide cloud hosting, automated video generation, or payment
            processing.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">2. User responsibility for backups</h2>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            You retain 100% ownership of every record and file stored in your workspace. You
            are responsible for exporting periodic backups (JSON or ZIP) and verifying that
            imported materials comply with applicable copyright and third-party model terms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold">3. Availability &amp; warranties</h2>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            The software is provided &ldquo;as is&rdquo; without warranties of uninterrupted browser
            persistence across OS updates, browser resets, or storage quota evictions.
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
