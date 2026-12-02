import React from 'react';
import Link from 'next/link';
import { AdSlot } from '@/components/AdSlot';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';

const GUIDES = [
  {
    id: 'prompt-structure',
    title: '01. Structuring Shot Prompts for Repeatable Results',
    readTime: '4 min guide',
    summary:
      'Separate subject action, lens focal length, camera rig motion, lighting temperature, and negative constraints so future takes stay debuggable.',
    points: [
      'Lead with framing and lens focal length (e.g., 35mm medium tracking shot) before atmospheric adjectives.',
      'Isolate camera velocity explicitly (slow 0.3m/s push-in vs. locked tripod) to avoid unpredictable motion sweeps.',
      'Store negative prompts separately in your Prompt Library and bump a new prompt version whenever you change lighting or motion terms.',
    ],
  },
  {
    id: 'character-bible',
    title: '02. Writing a Character Consistency Bible',
    readTime: '5 min guide',
    summary:
      'Why separating immutable visual anchors from scene-specific wardrobe prevents drift across multi-shot sequences.',
    points: [
      'Define "Things That Must Never Change" (hair silhouette, coat color, signature props, eye color) in a short checklist.',
      'Attach 2–3 well-lit reference images taken from front and three-quarter angles rather than heavily stylized frames.',
      'Use TAKELOG’s "Copy Character Description" action to paste identical phrasing into every shot prompt.',
    ],
  },
  {
    id: 'take-discipline',
    title: '03. Non-Destructive Multi-Take Version Control',
    readTime: '3 min guide',
    summary:
      'Never overwrite an earlier generation seed when testing a new prompt variation — log every attempt side by side.',
    points: [
      'Record the model version, CFG/motion settings, seed, and credit cost on each Take card immediately after downloading.',
      'Mark mediocre takes as Rejected with a 1-line note explaining why (e.g., "hand artifact at 3.2s") so you do not repeat the same settings.',
      'Approve only one winning take per shot to keep your Timeline and Cost Per Approved Shot metrics accurate.',
    ],
  },
  {
    id: 'backup-hygiene',
    title: '04. Local-First Asset & Backup Hygiene',
    readTime: '3 min guide',
    summary:
      'Keep your IndexedDB vault fast and resilient against browser cache resets.',
    points: [
      'Export a complete Project ZIP whenever a project moves from In Production to Completed.',
      'Monitor your browser storage usage bar in the Asset Vault and archive raw rejected video clips after final cut approval.',
      'Keep weekly JSON workspace backups in cloud drive or external SSD storage.',
    ],
  },
];

export default function ResourcesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6]">
      <PublicHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight">
            Production Resources &amp; Field Guides
          </h1>
          <p className="mt-3 text-base text-neutral-600 dark:text-neutral-300">
            Practical production methods for organizing prompts, preserving visual continuity,
            auditing takes, and managing local-first video archives.
          </p>
        </div>

        <AdSlot slotKey="resourcesUnitId" />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {GUIDES.map((guide) => (
            <article
              key={guide.id}
              className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-medium text-neutral-500">
                  Production Guide · {guide.readTime}
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold tracking-tight">
                  {guide.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {guide.summary}
                </p>
                <ul className="mt-4 space-y-2 border-t border-black/10 dark:border-white/[0.08] pt-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {guide.points.map((pt) => (
                    <li key={pt} className="flex gap-2">
                      <span className="text-violet-500 font-bold">·</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <AdSlot slotKey="articleUnitId" />

        <div className="mt-12 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Ready to put these workflows into practice?</h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              Open the TAKELOG workspace with built-in templates for 10s, 20s, and 30s spots, documentaries, and short films.
            </p>
          </div>
          <Link
            href="/workspace"
            className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 whitespace-nowrap shrink-0"
          >
            Open Workspace
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
