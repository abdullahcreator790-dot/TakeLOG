import React from 'react';
import Link from 'next/link';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6]">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight">
          About TAKELOG
        </h1>
        <p className="mt-4 text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
          TAKELOG is built around a simple premise: modern video creators generate dozens of
          experimental takes across multiple models, yet production memory is scattered across
          text files, chat threads, spreadsheets, and unnamed download folders.
        </p>

        <div className="mt-10 space-y-8 border-t border-black/10 dark:border-white/[0.08] pt-8">
          <section>
            <h2 className="text-lg font-bold">An organizer, never a generator</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              TAKELOG intentionally does not connect to external AI video, image, or text
              generation APIs. It acts as your independent production ledger — keeping your
              prompts, reference portraits, visual styles, take approvals, and expenditure
              records organized and portable.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold">Local-first architecture</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              Your projects, prompts, and media assets live directly inside your browser&apos;s
              IndexedDB storage. You do not need an account, and no creative assets leave your
              machine. Whenever you want to archive a finished film or move to another computer,
              export a complete ZIP archive or full JSON backup.
            </p>
          </section>

          <div className="pt-4">
            <Link
              href="/workspace"
              className="inline-flex items-center rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition-colors"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
