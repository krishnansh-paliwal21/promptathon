import { useMemo, useState } from 'react';
import {
  Search,
  X,
  PenSquare,
  Trash2,
  FolderOpen,
  Copy,
  Check,
  Sparkles,
  FileText,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { EmailDraft, RECIPIENT_ROLES, RecipientRole } from '../types/email';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

interface SavedDraftsPageProps {
  drafts: EmailDraft[];
  isLoading: boolean;
  loadError: string | null;
  isSeeding: boolean;
  onRefresh: () => void;
  onOpenDraft: (draft: EmailDraft) => void;
  onDeleteDraft: (id: string) => Promise<void>;
  onComposeNew: () => void;
  onSeedSampleDrafts: () => Promise<void>;
  onCopyDraft: (draft: EmailDraft) => void;
}

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return 'Updated just now';
  if (diffMinutes < 60) return `Updated ${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Updated yesterday';
  if (diffDays < 7) return `Updated ${diffDays} days ago`;

  return `Updated ${new Date(isoString).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;
}

export function SavedDraftsPage({
  drafts,
  isLoading,
  loadError,
  isSeeding,
  onRefresh,
  onOpenDraft,
  onDeleteDraft,
  onComposeNew,
  onSeedSampleDrafts,
  onCopyDraft,
}: SavedDraftsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | RecipientRole>('All');
  const [pendingDelete, setPendingDelete] = useState<EmailDraft | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredDrafts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return drafts.filter((draft) => {
      const matchesRole = roleFilter === 'All' || draft.recipientRole === roleFilter;
      if (!matchesRole) return false;
      if (!query) return true;

      return (
        draft.subject.toLowerCase().includes(query) ||
        draft.purpose.toLowerCase().includes(query) ||
        draft.recipientRole.toLowerCase().includes(query) ||
        draft.tone.toLowerCase().includes(query) ||
        draft.body.toLowerCase().includes(query)
      );
    });
  }, [drafts, searchQuery, roleFilter]);

  const handleQuickCopy = (draft: EmailDraft) => {
    onCopyDraft(draft);
    setCopiedId(draft.id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === draft.id ? null : current));
    }, 1800);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteDraft(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const hasFiltersActive = searchQuery.trim().length > 0 || roleFilter !== 'All';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Saved Drafts
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Reopen, edit, copy, or delete your private email drafts saved in Cloud Firestore.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 text-slate-500 dark:text-slate-400 ${
                isLoading ? 'animate-spin' : ''
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={onComposeNew}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            <PenSquare className="h-4 w-4" />
            <span>New Draft</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {loadError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 px-4 py-3 text-sm text-red-900 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4.5 w-4.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="text-xs font-semibold text-red-800 dark:text-red-300 hover:underline whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search & Interactive Role Filter Toolbar */}
      {!isLoading && drafts.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by subject, purpose, recipient role, or tone..."
                aria-label="Search saved drafts"
                className="block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 rounded"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              Showing {filteredDrafts.length} of {drafts.length}{' '}
              {drafts.length === 1 ? 'draft' : 'drafts'}
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter drafts by recipient role"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {(['All', ...RECIPIENT_ROLES] as const).map((role) => {
              const active = roleFilter === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'bg-[#0F172A] dark:bg-blue-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Loading Skeleton / Draft List / Empty States */}
      {isLoading ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {[1, 2, 3].map((row) => (
            <div key={row} className="p-5 sm:p-6 animate-pulse space-y-2.5">
              <div className="h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-1/3 rounded bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-4 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          ))}
        </div>
      ) : drafts.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <FileText className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            No saved drafts yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Drafts you generate and save will appear here securely under your account. Start by
            composing a new email or load a few sample campus drafts to explore.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onComposeNew}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 px-4 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <PenSquare className="h-4 w-4" />
              <span>Compose New Email</span>
            </button>
            <button
              type="button"
              disabled={isSeeding}
              onClick={onSeedSampleDrafts}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {isSeeding ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
              ) : (
                <Sparkles className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              )}
              <span>{isSeeding ? 'Saving Samples...' : 'Add Sample Campus Drafts'}</span>
            </button>
          </div>
        </div>
      ) : filteredDrafts.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-12 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            No matching drafts found
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            No saved drafts match your current search query or recipient role filter.
          </p>
          {hasFiltersActive && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setRoleFilter('All');
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <span>Clear Search &amp; Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden shadow-xs">
          {filteredDrafts.map((draft) => {
            const isCopied = copiedId === draft.id;
            return (
              <article
                key={draft.id}
                className="p-5 sm:p-6 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenDraft(draft)}
                      className="text-left font-display text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors leading-snug focus-visible:outline-none focus-visible:underline"
                    >
                      {draft.subject}
                    </button>
                  </div>

                  {/* Clean unboxed metadata row */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {draft.recipientRole}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                      ·
                    </span>
                    <span>{draft.tone} tone</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatRelativeTime(draft.updatedAt)}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {draft.purpose}
                  </p>
                </div>

                {/* Row Actions */}
                <div className="flex items-center gap-2 shrink-0 pt-1 lg:pt-0">
                  <button
                    type="button"
                    onClick={() => onOpenDraft(draft)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Open &amp; Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickCopy(draft)}
                    aria-label={`Copy draft ${draft.subject}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                    )}
                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDelete(draft)}
                    aria-label={`Delete draft ${draft.subject}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:border-red-200 dark:hover:border-red-800/70 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this draft?"
        description="This permanently removes the draft from your Cloud Firestore library. This action cannot be undone."
        itemPreview={pendingDelete?.subject}
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete Draft'}
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setPendingDelete(null);
        }}
      />
    </div>
  );
}
