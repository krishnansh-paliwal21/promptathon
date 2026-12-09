import React, { useState } from 'react';
import {
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { UserSession } from '../types/email';

type AuthScreen = 'login' | 'signup' | 'forgot';

interface AuthPageProps {
  onAuthenticate: (session: UserSession) => void;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage({ onAuthenticate }: AuthPageProps) {
  const [screen, setScreen] = useState<AuthScreen>('login');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [resetSubmitted, setResetSubmitted] = useState(false);

  const switchScreen = (next: AuthScreen) => {
    setScreen(next);
    setErrors({});
    setResetSubmitted(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleDemoAccess = () => {
    onAuthenticate({
      name: 'Aarav Sharma',
      email: 'aarav.sharma@university.edu',
      department: 'Computer Science · Student Demo',
      isDemoMode: true,
    });
  };

  const handleLoginSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!email.trim()) {
      nextErrors.email = 'Please enter your university or personal email address.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address (for example, name@university.edu).';
    }

    if (!password) {
      nextErrors.password = 'Please enter your password.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters long.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const nameFromEmail = email
      .trim()
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());

    onAuthenticate({
      name: nameFromEmail || 'University Student',
      email: email.trim(),
      department: 'Frontend Preview Session',
      isDemoMode: false,
    });
  };

  const handleSignupSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!fullName.trim()) {
      nextErrors.fullName = 'Please enter your full name.';
    }

    if (!email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Please create a password.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onAuthenticate({
      name: fullName.trim(),
      email: email.trim(),
      department: department.trim() || 'University Member · Frontend Preview',
      isDemoMode: false,
    });
  };

  const handleForgotSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!email.trim()) {
      nextErrors.email = 'Please enter the email address associated with your account.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setResetSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-12">
      {/* Left Brand & Value Context Column */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between bg-[#0F172A] text-white px-12 py-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Mail className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              Smart Email Writing Assistant
            </span>
          </div>

          <div className="mt-16 max-w-md">
            <p className="text-sm font-medium text-blue-300">Built for university communication</p>
            <h1 className="mt-3 font-display text-3xl xl:text-4xl font-semibold tracking-tight text-white leading-tight">
              Clear, respectful campus emails without the guesswork.
            </h1>
            <p className="mt-4 text-base text-slate-300 leading-relaxed">
              Draft well-structured messages for professors, department heads, college offices, and
              student club coordinators—then edit, copy, and organize them in one focused workspace.
            </p>
          </div>

          <div className="mt-12 space-y-6 border-t border-slate-800 pt-10 max-w-md">
            <div>
              <h2 className="text-sm font-semibold text-white">Tailored for academic roles</h2>
              <p className="mt-1 text-sm text-slate-400 leading-relaxed">
                Choose the recipient role and tone to get an appropriate salutation, structure, and
                closing right away.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Drafts only — never auto-sent</h2>
              <p className="mt-1 text-sm text-slate-400 leading-relaxed">
                Every message opens in the Draft Editor so you always review, personalize, and copy
                before sending from your email client.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-400 border-t border-slate-800 pt-6">
          <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0" />
          <span>Frontend UI Preview · No real account or external database connected yet</span>
        </div>
      </aside>

      {/* Right Authentication Form Area */}
      <main className="lg:col-span-7 xl:col-span-7 flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Mail className="h-4.5 w-4.5" />
            </div>
            <span className="font-display text-base font-semibold tracking-tight text-slate-900">
              Smart Email Writing Assistant
            </span>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm shadow-slate-900/[0.03]">
            {/* UI-Only Disclosure */}
            <div className="mb-6 rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600 leading-relaxed">
              <strong className="font-semibold text-slate-800">Frontend preview only:</strong>{' '}
              Authentication is UI-only and does not connect to a real account server yet. Use Demo
              Mode below for instant access.
            </div>

            {screen === 'login' && (
              <>
                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
                    Sign in to your workspace
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Access your email drafting tools and session drafts.
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} noValidate className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                      Email address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="you@university.edu"
                      aria-invalid={Boolean(errors.email)}
                      className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                        errors.email
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.email}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => switchScreen('forgot')}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password)
                            setErrors((prev) => ({ ...prev, password: undefined }));
                        }}
                        placeholder="Enter your password"
                        aria-invalid={Boolean(errors.password)}
                        className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                          errors.password
                            ? 'border-red-400 focus:border-red-500'
                            : 'border-slate-300 focus:border-blue-600'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:text-blue-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.password}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                  >
                    <span>Sign In (UI Preview)</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-xs text-slate-500">or preview immediately</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={handleDemoAccess}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <span>Continue in Demo Mode</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="mt-6 text-center text-sm text-slate-600">
                  New to Smart Email Writing Assistant?{' '}
                  <button
                    type="button"
                    onClick={() => switchScreen('signup')}
                    className="font-medium text-blue-600 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:underline"
                  >
                    Create an account
                  </button>
                </p>
              </>
            )}

            {screen === 'signup' && (
              <>
                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
                    Create your account
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Preview the student &amp; club coordinator email workspace.
                  </p>
                </div>

                <form onSubmit={handleSignupSubmit} noValidate className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Full name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName)
                          setErrors((prev) => ({ ...prev, fullName: undefined }));
                      }}
                      placeholder="e.g. Maya Patel"
                      aria-invalid={Boolean(errors.fullName)}
                      className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                        errors.fullName
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                    {errors.fullName && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.fullName}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-department"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Department or Club{' '}
                      <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="signup-department"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Computer Science · Robotics Club"
                      className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-sm font-medium text-slate-700"
                    >
                      University email
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="you@university.edu"
                      aria-invalid={Boolean(errors.email)}
                      className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                        errors.email
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.email}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password)
                            setErrors((prev) => ({ ...prev, password: undefined }));
                        }}
                        placeholder="At least 8 characters"
                        aria-invalid={Boolean(errors.password)}
                        className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                          errors.password
                            ? 'border-red-400 focus:border-red-500'
                            : 'border-slate-300 focus:border-blue-600'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.password}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-confirm-password"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Confirm password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="signup-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (errors.confirmPassword)
                            setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                        }}
                        placeholder="Re-enter your password"
                        aria-invalid={Boolean(errors.confirmPassword)}
                        className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                          errors.confirmPassword
                            ? 'border-red-400 focus:border-red-500'
                            : 'border-slate-300 focus:border-blue-600'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.confirmPassword}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                  >
                    <span>Create Account (UI Preview)</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-xs text-slate-500">or skip sign up</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={handleDemoAccess}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <span>Continue in Demo Mode</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="mt-6 text-center text-sm text-slate-600">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchScreen('login')}
                    className="font-medium text-blue-600 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:underline"
                  >
                    Sign in
                  </button>
                </p>
              </>
            )}

            {screen === 'forgot' && (
              <>
                <button
                  type="button"
                  onClick={() => switchScreen('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-4"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to sign in</span>
                </button>

                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
                    Reset your password
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Enter your email address to preview the password recovery flow.
                  </p>
                </div>

                {resetSubmitted ? (
                  <div className="mt-6 rounded-lg bg-emerald-50 border border-emerald-200 p-4">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-emerald-900">
                          Demo reset preview confirmed
                        </p>
                        <p className="mt-1 text-xs text-emerald-800 leading-relaxed">
                          In a connected backend, a password reset link would be sent to{' '}
                          <span className="font-medium">{email}</span>. Because this is a
                          frontend-only preview, no email was sent.
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => switchScreen('login')}
                        className="px-3.5 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors"
                      >
                        Return to Sign In
                      </button>
                      <button
                        type="button"
                        onClick={handleDemoAccess}
                        className="px-3.5 py-2 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        Continue in Demo Mode
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="forgot-email"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Email address
                      </label>
                      <input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="you@university.edu"
                        aria-invalid={Boolean(errors.email)}
                        className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                          errors.email
                            ? 'border-red-400 focus:border-red-500'
                            : 'border-slate-300 focus:border-blue-600'
                        }`}
                      />
                      {errors.email && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                    >
                      <span>Send Reset Link (UI Preview)</span>
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
