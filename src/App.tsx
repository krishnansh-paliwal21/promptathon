/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import {
  AppPage,
  ComposeInput,
  EmailDraft,
  ToastMessage,
  UserSession,
} from './types/email';
import { createInitialDemoDrafts } from './data/demoDrafts';
import { generateDemoEmail } from './services/demoEmailGenerator';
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
  const [session, setSession] = useState<UserSession | null>(null);
  const [activePage, setActivePage] = useState<AppPage>('compose');
  const [composeInput, setComposeInput] = useState<ComposeInput>(DEFAULT_COMPOSE_INPUT);
  const [drafts, setDrafts] = useState<EmailDraft[]>(() => createInitialDemoDrafts());
  const [activeDraft, setActiveDraft] = useState<EmailDraft | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [variantCounter, setVariantCounter] = useState(0);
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
      }, 3600);
    },
    [dismissToast]
  );

  const handleAuthenticate = (nextSession: UserSession) => {
    setSession(nextSession);
    setActivePage('compose');
    pushToast(
      'info',
      nextSession.isDemoMode ? 'Entered Demo Mode' : `Welcome, ${nextSession.name}`,
      'Frontend session active. All drafts stay in your browser session.'
    );
  };

  const handleLogout = () => {
    setSession(null);
    setActivePage('compose');
    setActiveDraft(null);
    setHasUnsavedChanges(false);
    pushToast('info', 'Signed out', 'You have returned to the sign-in screen.');
  };

  const handleGenerateEmail = async (input: ComposeInput) => {
    if (!input.purpose.trim()) {
      pushToast('error', 'Purpose is required', 'Describe why you are writing before generating.');
      return;
    }

    setIsGenerating(true);
    await new Promise((resolve) => window.setTimeout(resolve, 650));

    const generated = generateDemoEmail(input, session?.name, 0);
    const newDraft: EmailDraft = {
      id: `draft-${Date.now()}`,
      subject: generated.subject,
      body: generated.body,
      recipientRole: input.recipientRole,
      tone: input.tone,
      purpose: input.purpose.trim(),
      keyPoints: input.keyPoints.trim(),
      updatedAt: new Date().toISOString(),
      isDemo: false,
      isSaved: false,
    };

    setVariantCounter(1);
    setActiveDraft(newDraft);
    setHasUnsavedChanges(true);
    setIsGenerating(false);
    setActivePage('editor');
    pushToast(
      'success',
      'Demo draft ready',
      'Review, personalize placeholders, and save or copy when ready.'
    );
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

  const handleSaveDraft = (): { ok: boolean; message: string } => {
    if (!activeDraft) {
      return { ok: false, message: 'No active draft found to save.' };
    }

    if (!activeDraft.subject.trim()) {
      pushToast('error', 'Subject cannot be empty', 'Add a subject line before saving this draft.');
      return { ok: false, message: 'Please enter a subject line before saving.' };
    }

    if (!activeDraft.body.trim()) {
      pushToast('error', 'Email body cannot be empty', 'Write your message before saving.');
      return { ok: false, message: 'Please enter an email body before saving.' };
    }

    const savedDraft: EmailDraft = {
      ...activeDraft,
      subject: activeDraft.subject.trim(),
      body: activeDraft.body,
      updatedAt: new Date().toISOString(),
      isSaved: true,
    };

    setDrafts((prev) => {
      const exists = prev.some((item) => item.id === savedDraft.id);
      if (exists) {
        return [savedDraft, ...prev.filter((item) => item.id !== savedDraft.id)];
      }
      return [savedDraft, ...prev];
    });

    setActiveDraft(savedDraft);
    setHasUnsavedChanges(false);
    pushToast(
      'success',
      'Draft saved to session',
      'You can reopen or edit it anytime from Saved Drafts.'
    );

    return {
      ok: true,
      message: 'Draft saved in your current browser session.',
    };
  };

  const handleRegenerateDraft = async () => {
    if (!activeDraft) return;

    setIsRegenerating(true);
    await new Promise((resolve) => window.setTimeout(resolve, 550));

    const nextVariant = variantCounter + 1;
    const generated = generateDemoEmail(
      {
        recipientRole: activeDraft.recipientRole,
        tone: activeDraft.tone,
        purpose: activeDraft.purpose || activeDraft.subject,
        keyPoints: activeDraft.keyPoints,
      },
      session?.name,
      nextVariant
    );

    setVariantCounter(nextVariant);
    setActiveDraft((prev) =>
      prev
        ? {
            ...prev,
            subject: generated.subject,
            body: generated.body,
            updatedAt: new Date().toISOString(),
          }
        : prev
    );
    setHasUnsavedChanges(true);
    setIsRegenerating(false);
    pushToast('info', 'Draft regenerated', 'Created an alternate phrasing using the demo generator.');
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

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((item) => item.id !== id));
    setActiveDraft((current) => (current && current.id === id ? null : current));
    pushToast('info', 'Draft deleted', 'Removed from Saved Drafts for this session.');
  };

  const handleRestoreDemoDrafts = () => {
    setDrafts(createInitialDemoDrafts());
    pushToast('success', 'Demo drafts restored', 'Loaded the sample university email drafts.');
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

  if (!session) {
    return (
      <>
        <AuthPage onAuthenticate={handleAuthenticate} />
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
        onLogout={handleLogout}
      >
        {activePage === 'compose' && (
          <ComposePage
            formData={composeInput}
            onChange={setComposeInput}
            onGenerate={handleGenerateEmail}
            isGenerating={isGenerating}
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
            isRegenerating={isRegenerating}
            hasUnsavedChanges={hasUnsavedChanges}
          />
        )}

        {activePage === 'drafts' && (
          <SavedDraftsPage
            drafts={drafts}
            onOpenDraft={handleOpenDraft}
            onDeleteDraft={handleDeleteDraft}
            onComposeNew={() => setActivePage('compose')}
            onRestoreDemoDrafts={handleRestoreDemoDrafts}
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
