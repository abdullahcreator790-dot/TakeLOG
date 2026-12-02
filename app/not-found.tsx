import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#101114] px-4 py-16 text-[#101114] dark:text-[#F3F4F6]">
      <div className="w-full max-w-md rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-8 text-center shadow-xl">
        <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-violet-500">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
          This production page wasn&apos;t found.
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          Return to your local studio workspace or the TAKELOG home page.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Open Workspace</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-xl border border-black/15 dark:border-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
