/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut } from 'firebase/auth';
import { Loader2, Mail } from 'lucide-react';
import { auth } from './firebase';
import { useTheme } from './hooks/useTheme';
import {
  AppPage,
  CLIENT_FIELD_LIMITS,
  ComposeInput,
  EmailDraft,
  ToastMessage,
  UserSession,
} from './types/email';
import { createInitialDemoDrafts } from './data/demoDrafts';
import {
  ApiClientError,
  createDraftApi,
  deleteDraftApi,
  generateEmailApi,
  listDraftsApi,
  updateDraftApi,
} from './services/apiClient';
import { AuthPage } from './pages/AuthPage';
import { AppLayout } from './components/layout/AppLayout';
import { ComposePage } from './pages/ComposePage';
import { DraftEditorPage } from './pages/DraftEditorPage';
import { SavedDraftsPage } from './pages/SavedDraftsPage';
import { WritingTipsPage } from './pages/WritingTipsPage';
import { ToastStack } from './components/ui/Toast';

const DEFAULT_COMPOSE_INPUT: ComposeInput = {
  recipientRole: 'Professor',
  tone: 'Polite',
  purpose: '',
  keyPoints: '',
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);
  const [activePage, setActivePage] = useState<AppPage>('compose');
  const [composeInput, setComposeInput] = useState<ComposeInput>(DEFAULT_COMPOSE_INPUT);
  const [drafts, setDrafts] = useState<EmailDraft[]>([]);
  const [isLoadingDrafts, setIsLoadingDrafts] = useState(false);
  const [draftsLoadError, setDraftsLoadError] = useState<string | null>(null);
  const [isSeedingDrafts, setIsSeedingDrafts] = useState(false);

  const [activeDraft, setActiveDraft] = useState<EmailDraft | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, description }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3800);
    },
    [dismissToast]
  );

  const fetchDrafts = useCallback(async () => {
    setIsLoadingDrafts(true);
    setDraftsLoadError(null);
    try {
      const loaded = await listDraftsApi();
      setDrafts(loaded);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to load saved drafts from Firestore.';
      setDraftsLoadError(msg);
    } finally {
      setIsLoadingDrafts(false);
    }
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const displayName =
          firebaseUser.displayName?.trim() ||
          firebaseUser.email?.split('@')[0] ||
          'University Member';
        setSession({
          uid: firebaseUser.uid,
          name: displayName,
          email: firebaseUser.email ?? '',
          emailVerified: firebaseUser.emailVerified,
        });
      } else {
        setSession(null);
        setDrafts([]);
        setActiveDraft(null);
        setActivePage('compose');
        setHasUnsavedChanges(false);
        setGenerationError(null);
        setDraftsLoadError(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  // Fetch user's drafts once authenticated
  useEffect(() => {
    if (!authReady || !session?.uid) return;
    void fetchDrafts();
  }, [authReady, session?.uid, fetchDrafts]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      pushToast('info', 'Signed out', 'You have been logged out securely.');
    } catch {
      pushToast('error', 'Logout failed', 'Unable to sign out right now. Please try again.');
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      pushToast(
        'success',
        'Verification email sent',
        'Check your inbox and click the verification link.'
      );
    } catch {
      pushToast(
        'error',
        'Could not resend email',
        'Please wait a minute before requesting another verification email.'
      );
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setSession((prev) =>
        prev
          ? {
              ...prev,
              emailVerified: refreshed.emailVerified,
            }
          : prev
      );
      if (refreshed.emailVerified) {
        pushToast('success', 'Email verified', 'You can now save and manage drafts in Firestore.');
      } else {
        pushToast(
          'info',
          'Not verified yet',
          'Open the verification link in your inbox, then click I’ve Verified again.'
        );
      }
    } catch {
      pushToast('error', 'Refresh failed', 'Could not check verification status right now.');
    }
  };

  const handleGenerateEmail = async (input: ComposeInput) => {
    if (!input.purpose.trim()) {
      setGenerationError('Please describe the purpose of your email before generating.');
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const generated = await generateEmailApi({
        recipientRole: input.recipientRole,
        purpose: input.purpose.trim(),
        tone: input.tone,
        keyPoints: input.keyPoints.trim(),
      });

      const newDraft: EmailDraft = {
        id: `unsaved_${Date.now()}`,
        subject: generated.subject,
        body: generated.body,
        recipientRole: input.recipientRole,
        tone: input.tone,
        purpose: input.purpose.trim(),
        keyPoints: input.keyPoints.trim(),
        updatedAt: new Date().toISOString(),
        isSaved: false,
      };

      setActiveDraft(newDraft);
      setHasUnsavedChanges(true);
      setActivePage('editor');
      pushToast(
        'success',
        'Email draft generated',
        'Review, edit placeholders, and save or copy when ready.'
      );
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Failed to generate email draft. Please try again.';
      setGenerationError(message);
      pushToast('error', 'Generation failed', message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateDraftFields = (updates: { subject?: string; body?: string }) => {
    setActiveDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ...updates,
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleSaveDraft = async (): Promise<{ ok: boolean; message: string }> => {
    if (!activeDraft) {
      return { ok: false, message: 'No active draft found to save.' };
    }

    const subject = activeDraft.subject.trim();
    const body = activeDraft.body.trim();

    if (!subject) {
      pushToast('error', 'Subject cannot be empty', 'Add a subject line before saving.');
      return { ok: false, message: 'Please enter a subject line before saving.' };
    }

    if (subject.length > CLIENT_FIELD_LIMITS.subjectMax) {
      return {
        ok: false,
        message: `Subject must be at most ${CLIENT_FIELD_LIMITS.subjectMax} characters.`,
      };
    }

    if (!body) {
      pushToast('error', 'Email body cannot be empty', 'Write your message before saving.');
      return { ok: false, message: 'Please enter an email body before saving.' };
    }

    if (body.length > CLIENT_FIELD_LIMITS.bodyMax) {
      return {
        ok: false,
        message: `Email body must be at most ${CLIENT_FIELD_LIMITS.bodyMax} characters.`,
      };
    }

    setIsSaving(true);
    try {
      const payload = {
        recipientRole: activeDraft.recipientRole,
        purpose: activeDraft.purpose.trim() || subject,
        tone: activeDraft.tone,
        keyPoints: activeDraft.keyPoints.trim(),
        subject,
        body,
      };

      const saved = activeDraft.isSaved
        ? await updateDraftApi(activeDraft.id, payload)
        : await createDraftApi(payload);

      setDrafts((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
      setActiveDraft(saved);
      setHasUnsavedChanges(false);
      pushToast(
        'success',
        activeDraft.isSaved ? 'Draft updated' : 'Draft saved',
        'Stored securely in your Cloud Firestore drafts.'
      );

      return {
        ok: true,
        message: activeDraft.isSaved
          ? 'Draft updated in Cloud Firestore.'
          : 'Draft saved to Cloud Firestore.',
      };
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Failed to save draft. Please try again.';
      pushToast('error', 'Save failed', message);
      return { ok: false, message };
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegenerateDraft = async (): Promise<{ ok: boolean; message: string }> => {
    if (!activeDraft) {
      return { ok: false, message: 'No active draft to regenerate.' };
    }

    setIsRegenerating(true);
    try {
      const generated = await generateEmailApi({
        recipientRole: activeDraft.recipientRole,
        purpose: activeDraft.purpose || activeDraft.subject,
        tone: activeDraft.tone,
        keyPoints: activeDraft.keyPoints,
      });

      setActiveDraft((prev) =>
        prev
          ? {
              ...prev,
              subject: generated.subject,
              body: generated.body,
            }
          : prev
      );
      setHasUnsavedChanges(true);
      pushToast('info', 'Draft regenerated', 'Created a fresh variation using Gemini AI.');
      return {
        ok: true,
        message: 'Generated a fresh draft variation. Click Save Draft to store your changes.',
      };
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to regenerate email right now. Please try again.';
      pushToast('error', 'Regeneration failed', message);
      return { ok: false, message };
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleOpenDraft = (draft: EmailDraft) => {
    setActiveDraft({ ...draft, isSaved: true });
    setComposeInput({
      recipientRole: draft.recipientRole,
      tone: draft.tone,
      purpose: draft.purpose,
      keyPoints: draft.keyPoints,
    });
    setHasUnsavedChanges(false);
    setActivePage('editor');
  };

  const handleDeleteDraft = async (id: string) => {
    try {
      await deleteDraftApi(id);
      setDrafts((prev) => prev.filter((item) => item.id !== id));
      setActiveDraft((current) => (current && current.id === id ? null : current));
      pushToast('info', 'Draft deleted', 'Permanently removed from Cloud Firestore.');
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to delete draft. Please try again.';
      pushToast('error', 'Delete failed', message);
    }
  };

  const handleSeedSampleDrafts = async () => {
    if (isSeedingDrafts) return;
    setIsSeedingDrafts(true);
    try {
      const samples = createInitialDemoDrafts().slice(0, 3);
      const created: EmailDraft[] = [];
      for (const sample of samples) {
        const saved = await createDraftApi({
          recipientRole: sample.recipientRole,
          purpose: sample.purpose,
          tone: sample.tone,
          keyPoints: sample.keyPoints,
          subject: sample.subject,
          body: sample.body,
        });
        created.push(saved);
      }
      setDrafts((prev) => [...created, ...prev]);
      pushToast(
        'success',
        'Sample drafts added',
        `Saved ${created.length} starter campus drafts to your Firestore account.`
      );
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to save sample drafts right now.';
      pushToast('error', 'Could not add samples', message);
    } finally {
      setIsSeedingDrafts(false);
    }
  };

  const handleCopyDraftFromList = async (draft: EmailDraft) => {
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
      pushToast('success', 'Copied to clipboard', `Copied "${draft.subject}"`);
    } catch {
      pushToast('error', 'Clipboard unavailable', 'Open the draft to copy the text manually.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex flex-col items-center justify-center p-6">
        <div className="flex items-center gap-3 text-slate-900 dark:text-slate-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F172A] dark:bg-blue-600 text-white">
            <Mail className="h-4.5 w-4.5" />
          </div>
          <span className="font-display text-base font-semibold tracking-tight">
            Smart Email Writing Assistant
          </span>
        </div>
        <div className="mt-5 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
          <span>Restoring your session...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <AuthPage theme={theme} onToggleTheme={toggleTheme} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <AppLayout
        activePage={activePage}
        onNavigate={setActivePage}
        draftCount={drafts.length}
        session={session}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
        onResendVerification={handleResendVerification}
        onRefreshVerification={handleRefreshVerification}
      >
        {activePage === 'compose' && (
          <ComposePage
            formData={composeInput}
            onChange={setComposeInput}
            onGenerate={handleGenerateEmail}
            isGenerating={isGenerating}
            generationError={generationError}
            onClearError={() => setGenerationError(null)}
            onOpenTips={() => setActivePage('tips')}
          />
        )}

        {activePage === 'editor' && (
          <DraftEditorPage
            draft={activeDraft}
            onUpdateDraftFields={handleUpdateDraftFields}
            onSaveDraft={handleSaveDraft}
            onRegenerate={handleRegenerateDraft}
            onBackToCompose={() => setActivePage('compose')}
            onCopySuccess={() =>
              pushToast('success', 'Email copied', 'Ready to paste into your email client.')
            }
            onCopyError={() =>
              pushToast('error', 'Copy failed', 'Please copy the text manually from the editor.')
            }
            isSaving={isSaving}
            isRegenerating={isRegenerating}
            hasUnsavedChanges={hasUnsavedChanges}
          />
        )}

        {activePage === 'drafts' && (
          <SavedDraftsPage
            drafts={drafts}
            isLoading={isLoadingDrafts}
            loadError={draftsLoadError}
            isSeeding={isSeedingDrafts}
            onRefresh={() => void fetchDrafts()}
            onOpenDraft={handleOpenDraft}
            onDeleteDraft={handleDeleteDraft}
            onComposeNew={() => setActivePage('compose')}
            onSeedSampleDrafts={handleSeedSampleDrafts}
            onCopyDraft={handleCopyDraftFromList}
          />
        )}

        {activePage === 'tips' && (
          <WritingTipsPage onStartComposing={() => setActivePage('compose')} />
        )}
      </AppLayout>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
