import { useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { CLIENT_FIELD_LIMITS, EmailDraft } from '../types/email';

interface DraftEditorPageProps {
  draft: EmailDraft | null;
  onUpdateDraftFields: (updates: { subject?: string; body?: string }) => void;
  onSaveDraft: () => Promise<{ ok: boolean; message: string }>;
  onRegenerate: () => Promise<{ ok: boolean; message: string }>;
  onBackToCompose: () => void;
  onCopySuccess: () => void;
  onCopyError: () => void;
  isSaving: boolean;
  isRegenerating: boolean;
  hasUnsavedChanges: boolean;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function DraftEditorPage({
  draft,
  onUpdateDraftFields,
  onSaveDraft,
  onRegenerate,
  onBackToCompose,
  onCopySuccess,
  onCopyError,
  isSaving,
  isRegenerating,
  hasUnsavedChanges,
}: DraftEditorPageProps) {
  const [copied, setCopied] = useState(false);
  const [inlineFeedback, setInlineFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  if (!draft) {
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-10 text-center max-w-xl mx-auto">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          No draft currently open
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Generate a new email draft from the Compose page or open an existing item from Saved
          Drafts.
        </p>
        <button
          type="button"
          onClick={onBackToCompose}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Go to Compose</span>
        </button>
      </div>
    );
  }

  const busy = isSaving || isRegenerating;

  const handleCopy = async () => {
    const fullEmail = `Subject: ${draft.subject.trim()}\n\n${draft.body.trim()}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(fullEmail);
      } else {
        const tempArea = document.createElement('textarea');
        tempArea.value = fullEmail;
        tempArea.style.position = 'fixed';
        tempArea.style.opacity = '0';
        document.body.appendChild(tempArea);
        tempArea.select();
        document.execCommand('copy');
        document.body.removeChild(tempArea);
      }
      setCopied(true);
      setInlineFeedback({
        type: 'success',
        text: 'Subject and email body copied to your clipboard.',
      });
      onCopySuccess();
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setInlineFeedback({
        type: 'error',
        text: 'Unable to access clipboard automatically. Please select and copy the text manually.',
      });
      onCopyError();
    }
  };

  const handleSave = async () => {
    setInlineFeedback(null);
    const result = await onSaveDraft();
    setInlineFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.message,
    });
  };

  const handleRegenerateClick = async () => {
    setInlineFeedback(null);
    const result = await onRegenerate();
    setInlineFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.message,
    });
  };

  const wordCount = countWords(draft.body);

  return (
    <div className="space-y-6">
      {/* Top Action & Navigation Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCompose}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors self-start whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Compose</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRegenerateClick}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isRegenerating ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            ) : (
              <RefreshCw className="h-4 w-4 text-slate-500" />
            )}
            <span>{isRegenerating ? 'Regenerating...' : 'Regenerate'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4 text-slate-500" />
            )}
            <span>{copied ? 'Copied' : 'Copy Email'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>
              {isSaving ? 'Saving...' : draft.isSaved ? 'Update Draft' : 'Save Draft'}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {inlineFeedback && (
        <div
          role={inlineFeedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            inlineFeedback.type === 'success'
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              : 'bg-red-50/70 border-red-200 text-red-900'
          }`}
        >
          {inlineFeedback.type === 'success' ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5" />
          )}
          <span>{inlineFeedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Editable Draft Document */}
        <section className="lg:col-span-8 rounded-xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs">
          {/* Unboxed Metadata Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-900">To: {draft.recipientRole}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{draft.tone} tone</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>Gemini AI Draft</span>
            </div>

            <div className="font-mono text-xs text-slate-500 tabular-nums">
              {draft.isSaved && !hasUnsavedChanges
                ? `Saved at ${formatTimestamp(draft.updatedAt)}`
                : hasUnsavedChanges
                  ? 'Unsaved edits'
                  : 'Not yet saved'}
            </div>
          </div>

          <div className="space-y-5">
            {/* Subject Field */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="draft-subject" className="block text-sm font-medium text-slate-800">
                  Subject Line
                </label>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {draft.subject.length} / {CLIENT_FIELD_LIMITS.subjectMax}
                </span>
              </div>
              <input
                id="draft-subject"
                type="text"
                maxLength={CLIENT_FIELD_LIMITS.subjectMax}
                disabled={busy}
                value={draft.subject}
                onChange={(e) => {
                  setInlineFeedback(null);
                  onUpdateDraftFields({ subject: e.target.value });
                }}
                placeholder="Enter a clear, specific email subject"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50"
              />
            </div>

            {/* Body Textarea */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="draft-body" className="block text-sm font-medium text-slate-800">
                  Email Body
                </label>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {wordCount} {wordCount === 1 ? 'word' : 'words'}
                </span>
              </div>
              <textarea
                id="draft-body"
                rows={15}
                maxLength={CLIENT_FIELD_LIMITS.bodyMax}
                disabled={busy}
                value={draft.body}
                onChange={(e) => {
                  setInlineFeedback(null);
                  onUpdateDraftFields({ body: e.target.value });
                }}
                placeholder="Write or refine your email message here..."
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50 resize-y"
              />
            </div>
          </div>

          {/* Safety Footer */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
            <ShieldAlert className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Replace any bracketed placeholders such as{' '}
              <code className="font-mono text-slate-700">[Last Name]</code> or{' '}
              <code className="font-mono text-slate-700">[Course Code]</code> before copying into
              your university mail client. This assistant never sends emails automatically.
            </p>
          </div>
        </section>

        {/* Right Context Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl bg-white border border-slate-200 p-6">
            <h3 className="font-display text-sm font-semibold text-slate-900">Draft Brief</h3>
            <p className="mt-1 text-xs text-slate-500">
              Original parameters used for this email draft.
            </p>

            <dl className="mt-5 space-y-4 text-sm">
              <div className="pb-3.5 border-b border-slate-100">
                <dt className="text-xs text-slate-500">Recipient Role</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{draft.recipientRole}</dd>
              </div>
              <div className="pb-3.5 border-b border-slate-100">
                <dt className="text-xs text-slate-500">Selected Tone</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{draft.tone}</dd>
              </div>
              <div className={draft.keyPoints.trim() ? 'pb-3.5 border-b border-slate-100' : ''}>
                <dt className="text-xs text-slate-500">Purpose</dt>
                <dd className="mt-1 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {draft.purpose || 'Not specified'}
                </dd>
              </div>
              {draft.keyPoints.trim() && (
                <div>
                  <dt className="text-xs text-slate-500">Key Points</dt>
                  <dd className="mt-1 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {draft.keyPoints}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-800">Private Firestore storage</p>
            <p className="mt-1">
              Clicking <strong className="font-medium text-slate-800">Save Draft</strong> stores
              your draft privately under your account in Cloud Firestore so you can access it across
              sessions.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
