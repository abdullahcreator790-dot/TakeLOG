'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Copy, Search } from 'lucide-react';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { formatCurrency } from '@/lib/logic';

export default function GenerationHistoryPage() {
  const { takes, shots, projects, notify } = useWorkspace();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const sortedTakes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...takes]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((t) => {
        if (statusFilter !== 'All' && t.status !== statusFilter) return false;
        if (!q) return true;
        return (
          t.label.toLowerCase().includes(q) ||
          t.prompt.toLowerCase().includes(q) ||
          t.provider.toLowerCase().includes(q) ||
          t.seed.toLowerCase().includes(q)
        );
      });
  }, [search, statusFilter, takes]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify('Take prompt copied', 'success');
    } catch {
      notify('Clipboard unavailable', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
          Generation History
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Complete immutable audit log of every recorded shot take across all projects.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-1 w-fit">
          {['All', 'Generated', 'In Review', 'Approved', 'Rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-violet-600 text-white'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search model, seed, prompt..."
            className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#191B21] pl-9 pr-3.5 py-2 text-sm outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {sortedTakes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] p-12 text-center">
          <h2 className="text-base font-bold">No generation takes logged</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Record takes inside any project shot to maintain a searchable generation history.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-black/10 dark:border-white/[0.08] text-xs text-neutral-500">
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Project / Shot</th>
                <th className="px-4 py-3 font-semibold">Take</th>
                <th className="px-4 py-3 font-semibold">Model &amp; Seed</th>
                <th className="px-4 py-3 font-semibold">Prompt</th>
                <th className="px-4 py-3 font-semibold text-right">Cost</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10 dark:divide-white/[0.08] text-xs">
              {sortedTakes.map((tk) => {
                const proj = projects.find((p) => p.id === tk.projectId);
                const shot = shots.find((s) => s.id === tk.shotId);
                return (
                  <tr
                    key={tk.id}
                    className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                  >
                    <td className="px-4 py-3 font-[family-name:var(--font-mono)] text-neutral-500 whitespace-nowrap">
                      {new Date(tk.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/workspace/projects/view?id=${tk.projectId}&shot=${tk.shotId}`}
                        className="font-semibold hover:text-violet-500 block"
                      >
                        {proj?.title || 'Project'}
                      </Link>
                      <span className="text-neutral-500">
                        {shot ? `Shot ${shot.shotNumber}: ${shot.title}` : 'Shot'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">
                      #{tk.takeNumber} · {tk.label}
                    </td>
                    <td className="px-4 py-3 font-[family-name:var(--font-mono)] text-neutral-500">
                      <div>
                        {tk.provider || '—'} {tk.modelVersion}
                      </div>
                      <div>Seed: {tk.seed || '—'}</div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="line-clamp-2 font-[family-name:var(--font-mono)] text-neutral-600 dark:text-neutral-300">
                        {tk.prompt}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)] tabular-nums whitespace-nowrap">
                      {formatCurrency(tk.cost, tk.currency)}
                    </td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">
                      <span
                        className={
                          tk.status === 'Approved'
                            ? 'text-emerald-500'
                            : tk.status === 'Rejected'
                            ? 'text-red-400'
                            : 'text-violet-400'
                        }
                      >
                        {tk.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCopy(tk.prompt)}
                        aria-label={`Copy prompt for Take ${tk.takeNumber}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-black/15 dark:border-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
