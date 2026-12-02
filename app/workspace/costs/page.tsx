'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { computeCostAnalytics, formatCurrency } from '@/lib/logic';
import type { CurrencyCode } from '@/lib/types';

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];

export default function CostTrackerPage() {
  const {
    settings,
    expenses,
    projects,
    shots,
    saveExpense,
    deleteExpense,
    setPreferredCurrency,
  } = useWorkspace();

  const [modalOpen, setModalOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [provider, setProvider] = useState('');
  const [category, setCategory] = useState('Video Generation');
  const [cost, setCost] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(settings.preferredCurrency);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [creditsUsed, setCreditsUsed] = useState('0');
  const [notes, setNotes] = useState('');

  const analytics = useMemo(
    () =>
      computeCostAnalytics({
        expenses,
        projects,
        shots,
        preferredCurrency: settings.preferredCurrency,
      }),
    [expenses, projects, settings.preferredCurrency, shots]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider.trim()) return;
    await saveExpense({
      projectId: projectId || undefined,
      provider: provider.trim(),
      category: category.trim() || 'Video Generation',
      cost: Number(cost) || 0,
      currency,
      date,
      creditsUsed: Number(creditsUsed) || 0,
      notes: notes.trim(),
    });
    setModalOpen(false);
    setProvider('');
    setCost('');
    setCreditsUsed('0');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight">
            Cost Tracker
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Manual production expense ledger. All totals derive strictly from your logged entries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="pref-currency" className="text-xs font-semibold text-neutral-500">
              Display Currency
            </label>
            <select
              id="pref-currency"
              value={settings.preferredCurrency}
              onChange={(e) => setPreferredCurrency(e.target.value as CurrencyCode)}
              className="rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#191B21] px-3 py-2 text-xs font-semibold"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setCurrency(settings.preferredCurrency);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Record Expense</span>
          </button>
        </div>
      </div>

      {/* Calculated Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5">
          <p className="text-xs font-medium text-neutral-500">Total Recorded Spending</p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums">
            {formatCurrency(analytics.totalSpend, settings.preferredCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5">
          <p className="text-xs font-medium text-neutral-500">Current Month Spending</p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums">
            {formatCurrency(analytics.monthlySpend, settings.preferredCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5">
          <p className="text-xs font-medium text-neutral-500">
            Cost per Approved Shot ({analytics.approvedShotsCount})
          </p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums">
            {formatCurrency(analytics.costPerApprovedShot, settings.preferredCurrency)}
          </p>
        </div>
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5">
          <p className="text-xs font-medium text-neutral-500">
            Est. Cost per Finished Video
          </p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums">
            {formatCurrency(
              analytics.estimatedCostPerFinishedVideo,
              settings.preferredCurrency
            )}
          </p>
        </div>
      </div>

      {/* Breakdowns by Provider and Project */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5">
          <h2 className="text-sm font-bold">Spending by Provider</h2>
          {analytics.byProvider.length === 0 ? (
            <p className="mt-4 text-xs text-neutral-500">No provider spending logged yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {analytics.byProvider.map((row) => (
                <div
                  key={row.provider}
                  className="flex items-center justify-between text-xs border-b border-black/5 dark:border-white/5 pb-2"
                >
                  <div>
                    <span className="font-semibold">{row.provider}</span>
                    <span className="ml-2 text-neutral-500">
                      {row.count} entries · {row.credits.toLocaleString()} credits
                    </span>
                  </div>
                  <span className="font-[family-name:var(--font-mono)] font-bold tabular-nums">
                    {formatCurrency(row.total, settings.preferredCurrency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-5">
          <h2 className="text-sm font-bold">Spending by Project</h2>
          {analytics.byProject.length === 0 ? (
            <p className="mt-4 text-xs text-neutral-500">No project spending logged yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {analytics.byProject.map((row) => (
                <div
                  key={row.projectId}
                  className="flex items-center justify-between text-xs border-b border-black/5 dark:border-white/5 pb-2"
                >
                  <span className="font-semibold truncate">{row.projectTitle}</span>
                  <span className="font-[family-name:var(--font-mono)] font-bold tabular-nums">
                    {formatCurrency(row.total, settings.preferredCurrency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Expense Ledger Table */}
      <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21]">
        {expenses.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold">No production expenses logged yet</p>
            <p className="mt-1 text-xs text-neutral-500">
              Click &ldquo;Record Expense&rdquo; to track provider subscriptions, credit top-ups, or per-shot costs.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-black/10 dark:border-white/[0.08] text-neutral-500">
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Project</th>
                <th className="px-4 py-3 font-semibold">Provider</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-right">Credits</th>
                <th className="px-4 py-3 font-semibold text-right">Cost</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
                <th className="px-4 py-3 font-semibold text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10 dark:divide-white/[0.08]">
              {expenses.map((exp) => {
                const projTitle =
                  projects.find((p) => p.id === exp.projectId)?.title ||
                  'General Overhead';
                return (
                  <tr key={exp.id}>
                    <td className="px-4 py-3 font-[family-name:var(--font-mono)] whitespace-nowrap">
                      {exp.date}
                    </td>
                    <td className="px-4 py-3 font-medium">{projTitle}</td>
                    <td className="px-4 py-3 font-semibold">{exp.provider}</td>
                    <td className="px-4 py-3 text-neutral-500">{exp.category}</td>
                    <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)] tabular-nums">
                      {exp.creditsUsed || 0}
                    </td>
                    <td className="px-4 py-3 text-right font-[family-name:var(--font-mono)] font-semibold tabular-nums whitespace-nowrap">
                      {formatCurrency(exp.cost, exp.currency)}
                    </td>
                    <td className="px-4 py-3 text-neutral-500 max-w-xs truncate">
                      {exp.notes || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExpense(exp.id)}
                        aria-label={`Delete expense ${exp.provider}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-neutral-500 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Expense Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-white dark:bg-[#191B21] p-6 shadow-2xl space-y-4"
          >
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              Record Production Expense
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="exp-proj" className="block text-xs font-semibold mb-1">
                  Project
                </label>
                <select
                  id="exp-proj"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  <option value="">General Studio Overhead</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="exp-prov" className="block text-xs font-semibold mb-1">
                  Provider
                </label>
                <input
                  id="exp-prov"
                  type="text"
                  required
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="Runway, Kling, ElevenLabs..."
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="exp-cat" className="block text-xs font-semibold mb-1">
                  Expense Category
                </label>
                <input
                  id="exp-cat"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="exp-cost" className="block text-xs font-semibold mb-1">
                  Cost
                </label>
                <input
                  id="exp-cost"
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="exp-curr" className="block text-xs font-semibold mb-1">
                  Currency
                </label>
                <select
                  id="exp-curr"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3 py-2 text-sm"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="exp-date" className="block text-xs font-semibold mb-1">
                  Date
                </label>
                <input
                  id="exp-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="exp-credits" className="block text-xs font-semibold mb-1">
                  Credits Used
                </label>
                <input
                  id="exp-credits"
                  type="number"
                  min={0}
                  value={creditsUsed}
                  onChange={(e) => setCreditsUsed(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="exp-notes" className="block text-xs font-semibold mb-1">
                  Notes
                </label>
                <input
                  id="exp-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-black/15 dark:border-white/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white"
              >
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
