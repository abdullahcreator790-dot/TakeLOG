import React from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { AdSlot } from '@/components/AdSlot';
import { AssetMedia } from '@/components/AssetMedia';
import { LandingShowcase } from '@/components/LandingShowcase';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';

const CAPABILITIES = [
  {
    num: '01.',
    title: 'Shot-by-Shot Generation Logs',
    body: 'Track shot numbers, planned timestamps, aspect ratios, seeds, resolutions, frame rates, models, and exact prompts in one structured workspace.',
  },
  {
    num: '02.',
    title: 'Non-Destructive Multi-Take History',
    body: 'Log every video attempt side by side with separate prompts, seeds, and notes. Approve the winning cut without overwriting earlier takes.',
  },
  {
    num: '03.',
    title: 'Character, Style & Location Bibles',
    body: 'Keep multi-image character sheets, wardrobe rules, lighting specs, and continuity notes reusable across every project and shot.',
  },
  {
    num: '04.',
    title: 'Local-First Asset Vault & Cost Ledger',
    body: 'Store uploaded media blobs inside browser IndexedDB, monitor storage quotas, track manual generation spending, and export complete project ZIPs.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '1. Create a project',
    detail: 'Set aspect ratio, target platform, planned duration, and production status.',
  },
  {
    step: '2. Save characters and references',
    detail: 'Build reusable character sheets, visual styles, and location continuity rules.',
  },
  {
    step: '3. Organize generation prompts',
    detail: 'Attach prompts, negative prompts, and versioned revisions to individual shots.',
  },
  {
    step: '4. Track every take',
    detail: 'Compare attempts side by side, log manual credit costs, and approve the best cut.',
  },
  {
    step: '5. Export completed project records',
    detail: 'Download JSON workspace backups or full ZIP archives with all linked media.',
  },
];

const USE_CASES = [
  {
    role: 'AI Video & Short Film Creators',
    summary:
      'Maintain continuity across dozens of generated clips by locking character descriptions, seed logs, and lighting references per shot.',
  },
  {
    role: 'Commercial & Ad Teams',
    summary:
      'Structure 15-second and 30-second spots with client-ready shot sequences, take approvals, and per-project production cost accounting.',
  },
  {
    role: 'YouTube & Documentary Channels',
    summary:
      'Catalog B-roll prompts, archival references, and voiceover timings in a searchable prompt library with full revision history.',
  },
];

const FAQS = [
  {
    q: 'Does TAKELOG generate videos, images, or prompts with AI?',
    a: 'No. TAKELOG is strictly a creative production organization platform. It never calls external AI APIs or generates media. You log your own prompts, settings, models, costs, and generated files from whichever tools you use.',
  },
  {
    q: 'Where are my projects, prompts, and media files stored?',
    a: 'All workspace records and uploaded files are stored locally in your browser using IndexedDB. Nothing is transmitted to external servers. Because browser storage is tied to your device, you should export JSON or ZIP backups regularly.',
  },
  {
    q: 'Can I export a single project with its images and videos?',
    a: 'Yes. Every project workspace includes a ZIP export that bundles project metadata, shots, takes, linked characters, styles, locations, and all associated media files into one portable archive.',
  },
  {
    q: 'Does TAKELOG work offline?',
    a: 'Yes. After initial load, TAKELOG registers a service worker so you can open the workspace, edit shot logs, browse saved media, and manage costs offline.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6]">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-violet-600 dark:text-violet-400">
                TAKELOG · Your creative production memory
              </p>
              <h1
                className="mt-3 font-[family-name:var(--font-display)] font-bold tracking-tight text-[#101114] dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Every shot, prompt, character, and take in one studio log.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
                Organize video projects, individual shot sequences, exact generation prompts,
                reusable character bibles, multiple takes, and production costs — stored
                privately in your browser without cloud lock-in or AI clutter.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/resources"
                  className="inline-flex items-center rounded-xl border border-black/10 dark:border-white/15 px-5 py-3 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
                >
                  Read Production Guides
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] lg:min-h-[420px] overflow-hidden rounded-2xl border border-black/10 dark:border-white/[0.08] bg-[#191B21]">
                <AssetMedia
                  src="/images/hero-production-suite.jpg"
                  alt="TAKELOG pre-production studio desk with calibrated storyboard monitor"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5">
                  <p className="text-xs font-medium text-neutral-200">
                    Local-first production workspace · IndexedDB media vault · ZIP project archives
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Product Demonstration */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
                Inspect a live production record
              </h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                Switch between shot logs, multi-take approvals, and location continuity rules.
              </p>
            </div>
          </div>
          <LandingShowcase />
        </section>

        {/* Core Capabilities */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
              Built for production discipline, not prompt chaos
            </h2>
            <p className="mt-2 text-base text-neutral-600 dark:text-neutral-400">
              Stop losing winning seeds in chat threads or overwriting earlier takes in messy folders.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.num}
                className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 sm:p-7"
              >
                <h3 className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">
                  <span className="mr-2 font-[family-name:var(--font-mono)] text-violet-500">
                    {cap.num}{' '}
                  </span>
                  {cap.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {cap.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Optional AdSense Placement (hidden unless configured) */}
        <AdSlot slotKey="landingUnitId" />

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-black/10 dark:border-white/[0.08] bg-white/60 dark:bg-[#191B21]/40 py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
              How TAKELOG fits your workflow
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5"
                >
                  <h3 className="text-sm font-bold text-[#101114] dark:text-white">
                    {item.step}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Creator Use Cases */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Designed for working production teams
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {USE_CASES.map((uc) => (
              <div
                key={uc.role}
                className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6"
              >
                <h3 className="text-base font-bold">{uc.role}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {uc.summary}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
            Frequently asked questions
          </h2>
          <div className="mt-6 divide-y divide-black/10 dark:divide-white/[0.08] rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]">
            {FAQS.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-[#191B21] to-[#13151B] p-8 sm:p-12 text-white flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
                Start your local-first production log today.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-neutral-300">
                No sign-up required. Explore the sample short film project or start with a blank studio workspace.
              </p>
            </div>
            <Link
              href="/workspace"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Launch TAKELOG</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
