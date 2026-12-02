'use client';

import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Feedback');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<{
    name: string;
    email: string;
    topic: string;
    message: string;
    submittedAt: string;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const payload = {
      name: name.trim(),
      email: email.trim(),
      topic,
      message: message.trim(),
      submittedAt: new Date().toISOString(),
    };
    setSubmittedRecord(payload);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#101114] dark:bg-[#101114] dark:text-[#F3F4F6]">
      <PublicHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
          Contact TAKELOG
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          Share workflow feedback, bug reports, or template suggestions. Because TAKELOG is
          local-first, you can also download a copy of your message to attach to email.
        </p>

        {submittedRecord ? (
          <div className="mt-8 rounded-2xl border border-emerald-500/30 bg-white dark:bg-[#191B21] p-6">
            <div className="flex items-center gap-2 text-emerald-500 font-semibold">
              <Check className="h-5 w-5" />
              <span>Inquiry prepared</span>
            </div>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
              Your message from <span className="font-medium">{submittedRecord.name}</span>{' '}
              ({submittedRecord.topic}) has been logged locally. You can send it directly via
              your email client or submit another note.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`mailto:support@takelog.app?subject=${encodeURIComponent(
                  `[TAKELOG] ${submittedRecord.topic}`
                )}&body=${encodeURIComponent(
                  `From: ${submittedRecord.name} (${submittedRecord.email})\n\n${submittedRecord.message}`
                )}`}
                className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
              >
                Open in Email Client
              </a>
              <button
                type="button"
                onClick={() => setSubmittedRecord(null)}
                className="rounded-xl border border-black/10 dark:border-white/10 px-4 py-2 text-sm font-medium"
              >
                Write Another Message
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5 rounded-2xl border border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#191B21] p-6 sm:p-8"
          >
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="contact-name" className="block text-sm font-medium mb-1.5">
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-sm font-medium mb-1.5">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label htmlFor="contact-topic" className="block text-sm font-medium mb-1.5">
                Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#101114] px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
              >
                <option value="General Feedback">General Feedback</option>
                <option value="Feature Suggestion">Feature Suggestion</option>
                <option value="Bug Report">Bug Report</option>
                <option value="Advertising & Partnerships">Advertising &amp; Partnerships</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-medium mb-1.5">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition-colors"
            >
              Prepare Message
            </button>
          </form>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
