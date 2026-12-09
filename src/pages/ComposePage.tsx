import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Loader2,
  AlertCircle,
  RotateCcw,
  ArrowUpRight,
  Info,
} from 'lucide-react';
import {
  CLIENT_FIELD_LIMITS,
  ComposeInput,
  ComposePreset,
  EMAIL_TONES,
  EmailTone,
  RECIPIENT_ROLES,
  RecipientRole,
} from '../types/email';
import { COMPOSE_PRESETS } from '../data/demoDrafts';

interface ComposePageProps {
  formData: ComposeInput;
  onChange: (next: ComposeInput) => void;
  onGenerate: (input: ComposeInput) => Promise<void>;
  isGenerating: boolean;
  generationError: string | null;
  onClearError: () => void;
  onOpenTips: () => void;
}

export function ComposePage({
  formData,
  onChange,
  onGenerate,
  isGenerating,
  generationError,
  onClearError,
  onOpenTips,
}: ComposePageProps) {
  const [purposeError, setPurposeError] = useState<string | null>(null);
  const purposeInputRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    onClearError();

    if (!formData.purpose.trim()) {
      setPurposeError(
        'Please describe the purpose of your email before generating a draft.'
      );
      purposeInputRef.current?.focus();
      return;
    }

    if (formData.purpose.trim().length > CLIENT_FIELD_LIMITS.purposeMax) {
      setPurposeError(
        `Purpose must be at most ${CLIENT_FIELD_LIMITS.purposeMax} characters.`
      );
      purposeInputRef.current?.focus();
      return;
    }

    setPurposeError(null);
    await onGenerate(formData);
  };

  const handleApplyPreset = (preset: ComposePreset) => {
    setPurposeError(null);
    onClearError();
    onChange({
      recipientRole: preset.recipientRole,
      tone: preset.tone,
      purpose: preset.purpose,
      keyPoints: preset.keyPoints,
    });
  };

  const handleReset = () => {
    setPurposeError(null);
    onClearError();
    onChange({
      recipientRole: 'Professor',
      tone: 'Polite',
      purpose: '',
      keyPoints: '',
    });
  };

  const hasContent =
    formData.purpose.trim().length > 0 || formData.keyPoints.trim().length > 0;

  return (
    <div className="space-y-8">
      {/* Page Intro */}
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Write better emails, effortlessly.
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Choose who you are writing to, explain your purpose, and pick the right tone. We will
          generate a tailored draft with Gemini AI that you can edit, copy, and save—never sent
          automatically.
        </p>
      </div>

      {generationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 px-4 py-3 text-sm text-red-900 dark:text-red-200"
        >
          <AlertCircle className="h-4.5 w-4.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <span>{generationError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Primary Compose Form Card */}
        <section className="lg:col-span-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-5 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Email Details
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Server-side Gemini AI drafting · Never invents personal facts or auto-sends
              </p>
            </div>
            {hasContent && (
              <button
                type="button"
                onClick={handleReset}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear form</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {/* Role & Tone Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="recipient-role"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Recipient Role
                </label>
                <select
                  id="recipient-role"
                  value={formData.recipientRole}
                  disabled={isGenerating}
                  onChange={(e) =>
                    onChange({
                      ...formData,
                      recipientRole: e.target.value as RecipientRole,
                    })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {RECIPIENT_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Adjusts greeting, structure, and signature format.
                </p>
              </div>

              <div>
                <label
                  htmlFor="email-tone"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Tone
                </label>
                <select
                  id="email-tone"
                  value={formData.tone}
                  disabled={isGenerating}
                  onChange={(e) =>
                    onChange({
                      ...formData,
                      tone: e.target.value as EmailTone,
                    })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {EMAIL_TONES.map((tone) => (
                    <option key={tone} value={tone}>
                      {tone}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Sets phrasing warmth, formality, and closing style.
                </p>
              </div>
            </div>

            {/* Purpose (Required) */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="email-purpose"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Purpose <span className="text-red-600 dark:text-red-400">*</span>
                </label>
                <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                  {formData.purpose.length} / {CLIENT_FIELD_LIMITS.purposeMax}
                </span>
              </div>
              <textarea
                ref={purposeInputRef}
                id="email-purpose"
                rows={4}
                required
                maxLength={CLIENT_FIELD_LIMITS.purposeMax}
                disabled={isGenerating}
                value={formData.purpose}
                onChange={(e) => {
                  onChange({ ...formData, purpose: e.target.value });
                  if (purposeError && e.target.value.trim()) {
                    setPurposeError(null);
                  }
                }}
                placeholder="Describe why you are writing this email. For example: Request a 2-day extension for the CS 304 lab report due to representing the university at a hackathon."
                aria-invalid={Boolean(purposeError)}
                aria-describedby={purposeError ? 'purpose-error' : 'purpose-hint'}
                className={`mt-1.5 block w-full rounded-lg border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-800 disabled:text-slate-500 resize-y ${
                  purposeError
                    ? 'border-red-400 dark:border-red-500 focus:border-red-500'
                    : 'border-slate-300 dark:border-slate-700 focus:border-blue-500'
                }`}
              />
              {purposeError ? (
                <p
                  id="purpose-error"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{purposeError}</span>
                </p>
              ) : (
                <p id="purpose-hint" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  One or two clear sentences are enough to produce a focused draft.
                </p>
              )}
            </div>

            {/* Key Points (Optional) */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="email-key-points"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Key Points{' '}
                  <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span>
                </label>
                <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                  {formData.keyPoints.length} / {CLIENT_FIELD_LIMITS.keyPointsMax}
                </span>
              </div>
              <textarea
                id="email-key-points"
                rows={4}
                maxLength={CLIENT_FIELD_LIMITS.keyPointsMax}
                disabled={isGenerating}
                value={formData.keyPoints}
                onChange={(e) => onChange({ ...formData, keyPoints: e.target.value })}
                placeholder={`Course code, dates, deadlines, venue, or attachments to mention:\nCourse: CS 304 Section B\nOriginal due date: Friday 11:59 PM\nProposed submission: Sunday 11:59 PM`}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-800 disabled:text-slate-500 resize-y"
              />
            </div>

            {/* Submit Bar */}
            <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                <span>Opens in the Draft Editor — never sends automatically.</span>
              </p>

              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 px-6 py-3 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 disabled:bg-blue-400 dark:disabled:bg-blue-800 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating Email...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate Email</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Secondary Guidance & Quick-Start Column */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Quick-start campus examples
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Select a common university scenario to prefill the compose form.
            </p>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {COMPOSE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleApplyPreset(preset)}
                  className="group w-full text-left py-3 first:pt-1 last:pb-0 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:text-blue-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {preset.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 transition-colors" />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {preset.recipientRole} · {preset.tone}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-5">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Need etiquette guidance?
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Review concise campus examples for subject lines, faculty greetings, and polite
              closings before sending your final message.
            </p>
            <button
              type="button"
              onClick={onOpenTips}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline focus-visible:outline-none focus-visible:underline"
            >
              <span>Browse Writing Tips</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
