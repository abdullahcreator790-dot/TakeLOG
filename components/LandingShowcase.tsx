'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { AssetMedia } from './AssetMedia';

const TABS = [
  {
    id: 'shot',
    label: 'Shot & Prompt Log',
    title: 'Shot 02 — Elena Arrives at Observatory Window',
    meta: '16:9 · 00:08–00:16 · Kling 1.6 Pro · Seed 9104421',
    prompt:
      'Medium portrait shot of woman in charcoal herringbone wool coat with chin-length dark bob and silver lapel pin standing beside tall industrial concrete windows overlooking ocean mist, subtle breath movement, Leica 50mm overcast light.',
    negative: 'warped hands, coat color shift, bright sunlight, airbrushed skin',
    image: '/images/sample-character-elena.jpg',
  },
  {
    id: 'takes',
    label: 'Multi-Take Comparison',
    title: 'Shot 01 — Coastal Cliff Highway Approach',
    meta: '2 Recorded Takes · Take 2 Approved · Runway Gen-4 Turbo',
    prompt:
      'Wide cinema frame of a vintage silver coupe driving along a winding basalt cliffside road at blue hour, sea fog rolling over dark cliffs, warm amber headlights on wet asphalt, 35mm anamorphic film grain.',
    negative: 'sunny sky, modern SUV, neon glow, watermark, frame jitter',
    image: '/images/sample-shot-coastal-road.jpg',
  },
  {
    id: 'location',
    label: 'Location Continuity',
    title: 'North Head Coastal Observatory',
    meta: 'Interior · Overcast Daylight · Screen-Left Ocean Rule',
    prompt:
      'Architectural slow dolly-back inside brutalist concrete coastal observatory, vertical slit windows on screen left framing dark ocean surf, clean concrete floor reflections.',
    negative: 'people, furniture, camera shake, warped concrete beams',
    image: '/images/sample-location-observatory.jpg',
  },
];

export function LandingShowcase() {
  const [activeId, setActiveId] = useState(TABS[0].id);
  const [copied, setCopied] = useState(false);
  const active = TABS.find((t) => t.id === activeId) || TABS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 dark:border-white/[0.08] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveId(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeId === tab.id
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="font-[family-name:var(--font-mono)] text-xs text-neutral-500">
          {active.meta}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 aspect-video lg:aspect-auto lg:min-h-[320px] bg-[#101114]">
          <AssetMedia
            src={active.image}
            alt={active.title}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight">
              {active.title}
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-500">
                    Recorded Generation Prompt
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 dark:border-white/10 px-2.5 py-1 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Prompt</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 rounded-xl border border-black/10 dark:border-white/[0.08] bg-[#F7F8FA] dark:bg-[#101114] p-3.5 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {active.prompt}
                </p>
              </div>
              <div>
                <span className="text-xs font-semibold text-neutral-500">
                  Negative Prompt
                </span>
                <p className="mt-1.5 font-[family-name:var(--font-mono)] text-xs text-neutral-500 dark:text-neutral-400">
                  {active.negative}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-black/10 dark:border-white/[0.08] pt-4 text-xs text-neutral-500">
            <span>IndexedDB Local Storage</span>
            <span aria-hidden="true">·</span>
            <span>Zero Cloud Lock-In</span>
            <span aria-hidden="true">·</span>
            <span>Full ZIP &amp; JSON Export</span>
          </div>
        </div>
      </div>
    </div>
  );
}
