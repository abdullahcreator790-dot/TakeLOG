'use client';

import React, { useEffect, useRef } from 'react';
import { useWorkspace } from './WorkspaceProvider';

interface AdSlotProps {
  slotKey: 'landingUnitId' | 'resourcesUnitId' | 'articleUnitId';
  className?: string;
}

const VALID_PUBLISHER_REGEX = /^ca-pub-\d{10,20}$/;
const VALID_SLOT_REGEX = /^\d{6,16}$/;

/**
 * Monetization-ready AdSense placement component.
 * Remains completely hidden (renders null) unless a valid AdSense Publisher ID
 * and matching Ad Unit ID are explicitly configured by the site owner.
 * Never simulates fake advertisements or triggers automated interactions.
 */
export function AdSlot({ slotKey, className }: AdSlotProps) {
  const { settings } = useWorkspace();
  const insRef = useRef<HTMLModElement | null>(null);

  const pubId = (settings.adsense.publisherId || '').trim();
  const unitId = (settings.adsense[slotKey] || '').trim();
  const hasValidConfig =
    VALID_PUBLISHER_REGEX.test(pubId) && VALID_SLOT_REGEX.test(unitId);

  useEffect(() => {
    if (!hasValidConfig) return;
    const existingScript = document.querySelector(
      `script[data-takelog-adsense="${pubId}"]`
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        pubId
      )}`;
      script.crossOrigin = 'anonymous';
      script.dataset.takelogAdsense = pubId;
      document.head.appendChild(script);
    }
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Ignore if blocked by user agent
    }
  }, [hasValidConfig, pubId, unitId]);

  // Strict requirement: remain completely hidden when no valid publisher configuration exists
  if (!hasValidConfig) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={className || 'my-8 mx-auto max-w-4xl px-4'}
    >
      <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#191B21]/60 p-3">
        <p className="mb-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          Sponsored
        </p>
        <ins
          ref={insRef}
          className="adsbygoogle block"
          style={{ display: 'block' }}
          data-ad-client={pubId}
          data-ad-slot={unitId}
          data-ad-format="auto"
          data-full-width-responsive={
            settings.consent.allowAdPersonalization ? 'true' : 'false'
          }
        />
      </div>
    </aside>
  );
}
