'use client';

import React, { useState } from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';

interface AssetMediaProps {
  src?: string;
  alt: string;
  className?: string;
  kind?: 'image' | 'video';
  controls?: boolean;
}

export function AssetMedia({
  src,
  alt,
  className = 'h-full w-full object-cover',
  kind = 'image',
  controls = false,
}: AssetMediaProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#191B21] via-[#15171D] to-[#101114] text-neutral-500"
      >
        {kind === 'video' ? (
          <Film className="h-5 w-5 opacity-60" />
        ) : (
          <ImageIcon className="h-5 w-5 opacity-60" />
        )}
        <span className="max-w-[85%] truncate px-2 text-[11px] font-medium text-neutral-400">
          {alt}
        </span>
      </div>
    );
  }

  if (kind === 'video') {
    return (
      <video
        src={src}
        controls={controls}
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
