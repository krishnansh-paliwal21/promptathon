import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { WRITING_TIPS } from '../data/demoDrafts';

interface WritingTipsPageProps {
  onStartComposing: () => void;
}

export function WritingTipsPage({ onStartComposing }: WritingTipsPageProps) {
  return (
    <div className="space-y-8">
      {/* Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Campus Email Writing Guide
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Practical conventions for communicating clearly with professors, department heads,
            college offices, and student club coordinators.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartComposing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] dark:bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <span>Practice in Compose</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 6 Content Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {WRITING_TIPS.map((tip) => (
          <article
            key={tip.id}
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between shadow-xs"
          >
            <div>
              {/* Quiet text kicker + editorial index */}
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-medium text-blue-600 dark:text-blue-400 tabular-nums">
                  {tip.number}
                </span>
                <span>{tip.contextLabel}</span>
              </div>

              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {tip.title}
              </h3>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {tip.summary}
              </p>

              <ul className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-4 marker:text-slate-400 dark:marker:text-slate-600">
                {tip.guidance.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>

            {/* Practical Avoid vs Better Comparison */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 px-4 py-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Avoid</span>
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {tip.avoidExample}
                </p>
              </div>

              <div className="rounded-lg bg-blue-50/50 dark:bg-blue-950/35 px-4 py-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Better</span>
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                  {tip.betterExample}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Bottom Action Footer */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Ready to write your next email?
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Start with your recipient role and key points—then refine the draft in the editor.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartComposing}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 px-5 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          <span>Open Compose</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    </div>
  );
}
