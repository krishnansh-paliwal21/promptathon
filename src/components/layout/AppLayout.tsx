import React, { useState } from 'react';
import {
  Mail,
  PenSquare,
  FileText,
  BookOpen,
  LogOut,
  Menu,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { AppPage, UserSession } from '../../types/email';

interface AppLayoutProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  draftCount: number;
  session: UserSession;
  onLogout: () => void;
  onResendVerification: () => void;
  onRefreshVerification: () => void;
  children: React.ReactNode;
}

const PAGE_TITLES: Record<AppPage, { title: string; parent?: string }> = {
  compose: { title: 'Compose' },
  editor: { parent: 'Compose', title: 'Draft Editor' },
  drafts: { title: 'Saved Drafts' },
  tips: { title: 'Writing Tips' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppLayout({
  activePage,
  onNavigate,
  draftCount,
  session,
  onLogout,
  onResendVerification,
  onRefreshVerification,
  children,
}: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    id: 'compose' | 'drafts' | 'tips';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'compose', label: 'Compose', icon: PenSquare },
    { id: 'drafts', label: 'Saved Drafts', icon: FileText, count: draftCount },
    { id: 'tips', label: 'Writing Tips', icon: BookOpen },
  ];

  const handleSelectNav = (page: 'compose' | 'drafts' | 'tips') => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const pageMeta = PAGE_TITLES[activePage];
  const initials = getInitials(session.name);

  const renderNavLinks = () => (
    <nav aria-label="Primary navigation" className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          activePage === item.id || (activePage === 'editor' && item.id === 'compose');

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectNav(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              isActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon
                className={`h-4.5 w-4.5 shrink-0 ${
                  isActive ? 'text-blue-600' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {typeof item.count === 'number' && (
              <span
                className={`font-mono text-xs tabular-nums ${
                  isActive ? 'text-blue-700' : 'text-slate-400'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-200/80 shrink-0">
          <div className="flex h-8.5 w-8.5 items-center justify-center rounded-lg bg-[#0F172A] text-white shrink-0">
            <Mail className="h-4 w-4" />
          </div>
          <span className="font-display text-sm font-semibold tracking-tight text-slate-900 leading-tight">
            Smart Email Assistant
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">{renderNavLinks()}</div>

        <div className="border-t border-slate-200/80 px-5 py-4 text-xs text-slate-500 leading-relaxed">
          <p className="font-medium text-slate-700">Drafts Only</p>
          <p className="mt-0.5">
            Drafts sync privately to your Firestore account and are never sent automatically.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] bg-white border-r border-slate-200 flex flex-col shadow-xl">
            <div className="flex items-center justify-between gap-3 px-5 h-16 border-b border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <span className="font-display text-sm font-semibold text-slate-900 truncate">
                  Smart Email Assistant
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-5">{renderNavLinks()}</div>

            <div className="border-t border-slate-200 px-5 py-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700 font-display text-xs font-semibold">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{session.name}</p>
                  <p className="text-xs text-slate-500 truncate">{session.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden -ml-1.5 p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0 text-sm">
              {pageMeta.parent && (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('compose')}
                    className="text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap"
                  >
                    {pageMeta.parent}
                  </button>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate">
                {pageMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-900 leading-tight">{session.name}</p>
                <p className="text-xs text-slate-500 leading-tight mt-0.5">{session.email}</p>
              </div>
              <div
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-display text-xs font-semibold shrink-0"
              >
                {initials}
              </div>
            </div>

            <div className="hidden sm:block h-5 w-px bg-slate-200" aria-hidden="true" />

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <LogOut className="h-4 w-4 text-slate-500" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        {/* Email Verification Banner (for unverified email/password signups) */}
        {!session.emailVerified && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-3">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="font-semibold">Verify your email to save drafts:</strong> We
                  sent a verification link to <span className="font-medium">{session.email}</span>.
                  Firestore security rules require a verified email before saving or editing drafts.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onRefreshVerification}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>I&apos;ve Verified</span>
                </button>
                <button
                  type="button"
                  onClick={onResendVerification}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100/60 transition-colors whitespace-nowrap"
                >
                  Resend Email
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Page Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
