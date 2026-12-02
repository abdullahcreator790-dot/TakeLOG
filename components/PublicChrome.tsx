'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 dark:border-white/[0.08] bg-[#F7F8FA]/90 dark:bg-[#101114]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          href="/"
          className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#101114] dark:text-[#F4F5F7] whitespace-nowrap shrink-0"
        >
          TAKELOG
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-300"
        >
          <Link
            href="/#features"
            className="hover:text-[#101114] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Features
          </Link>
          <Link
            href="/#how-it-works"
            className="hover:text-[#101114] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </Link>
          <Link
            href="/resources"
            className="hover:text-[#101114] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Resources
          </Link>
          <Link
            href="/about"
            className="hover:text-[#101114] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            About
          </Link>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/workspace"
            className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
          >
            Open Workspace
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 dark:border-white/10 text-neutral-700 dark:text-neutral-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-black/10 dark:border-white/[0.08] bg-[#F7F8FA] dark:bg-[#101114] px-4 py-3 flex flex-col gap-1"
        >
          <Link
            href="/#features"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            Features
          </Link>
          <Link
            href="/#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            How It Works
          </Link>
          <Link
            href="/resources"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            Resources
          </Link>
          <Link
            href="/about"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            About
          </Link>
          <Link
            href="/contact"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            Contact
          </Link>
        </nav>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-black/10 dark:border-white/[0.08] bg-[#F7F8FA] dark:bg-[#101114] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link
              href="/"
              className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#101114] dark:text-[#F4F5F7]"
            >
              TAKELOG
            </Link>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Your creative production memory. A local-first studio organizer for
              projects, shots, prompts, characters, takes, and production budgets.
            </p>
            <p className="mt-4 text-xs text-neutral-500">
              Local-first storage in your browser. Export regular JSON or ZIP backups to safeguard your work.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101114] dark:text-[#F4F5F7]">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
              <li>
                <Link href="/workspace" className="hover:text-[#101114] dark:hover:text-white">
                  Open Workspace
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-[#101114] dark:hover:text-white">
                  Resources &amp; Guides
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#101114] dark:hover:text-white">
                  About TAKELOG
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#101114] dark:hover:text-white">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101114] dark:text-[#F4F5F7]">
              Legal &amp; Privacy
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
              <li>
                <Link href="/privacy" className="hover:text-[#101114] dark:hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#101114] dark:hover:text-white">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/workspace/settings" className="hover:text-[#101114] dark:hover:text-white">
                  Privacy &amp; Consent Settings
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-black/10 dark:border-white/[0.08] pt-6 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} TAKELOG. Local-first creative production workspace.</p>
          <p>No cloud tracking · No external AI generation</p>
        </div>
      </div>
    </footer>
  );
}
