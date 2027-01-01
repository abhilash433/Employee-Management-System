'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/api';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      if (user.mustChangePassword) {
        router.replace('/change-password');
      } else {
        router.replace(user.role === 'admin' ? '/admin' : '/employee');
      }
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const loggedInUser = await login(email.trim(), password);
      if (loggedInUser.mustChangePassword) {
        router.replace('/change-password');
      } else {
        router.replace(loggedInUser.role === 'admin' ? '/admin' : '/employee');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#FFFAF0] text-slate-900 sm:h-dvh sm:overflow-hidden">
      {/* Compact Sunlit Office Hero Banner */}
      <div className="relative h-[23vh] min-h-[135px] max-h-[210px] w-full shrink-0 overflow-hidden">
        <img
          src="/images/login-hero.jpg"
          alt="LessTaxi team collaborating in a bright modern workspace"
          className="h-full w-full object-cover object-[center_30%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FFFAF0]/5 via-[#FFFAF0]/20 to-[#FFFAF0]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#FFFAF0] via-[#FFFAF0]/95 to-transparent"
        />

        {/* Brand Badge in top-left */}
        <div className="absolute top-4 left-4 sm:top-5 sm:left-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#efe4cf] bg-[#FFFAF0]/90 px-3 py-1 shadow-sm backdrop-blur-md">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-extrabold text-amber-400">
              LT
            </span>
            <div className="leading-tight">
              <p className="text-[11px] font-bold tracking-wider text-slate-900">LESSTAXI</p>
              <p className="text-[9px] font-semibold text-amber-700">HR &amp; Attendance Portal</p>
            </div>
          </div>
        </div>
      </div>

      {/* Centered No-Scroll Content Area */}
      <main className="relative z-10 -mt-8 flex flex-1 flex-col items-center justify-center px-4 pb-4">
        {/* Centered Header */}
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Welcome Back
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Sign in to access your LessTaxi HR &amp; Attendance dashboard and continue where you
            left off.
          </p>
        </div>

        {/* Floral White Tinted Login Card */}
        <div className="mt-4 w-full max-w-[430px] rounded-[24px] border border-[#ecdcc2] bg-[#faf2e3] px-6 py-5 shadow-[0_18px_45px_-15px_rgba(120,85,40,0.14)] sm:px-7 sm:py-5">
          {error && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Email Address */}
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@lesstaxi.com"
                  className="w-full rounded-xl border border-[#e7d8be] bg-[#FFFAF0] py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#9a4400] focus:bg-white focus:ring-2 focus:ring-amber-600/15 focus:outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-semibold text-slate-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotHelp((prev) => !prev)}
                  className="text-xs font-semibold text-[#1e3a8a] transition-colors hover:text-[#9a4400]"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#e7d8be] bg-[#FFFAF0] py-2.5 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#9a4400] focus:bg-white focus:ring-2 focus:ring-amber-600/15 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-500 transition-colors hover:text-slate-800"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {showForgotHelp && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-[11px] leading-snug text-amber-950">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                <p>
                  Contact your LessTaxi Administrator to reset your password and receive a new
                  temporary password.
                </p>
              </div>
            )}

            {/* Signature Navy-to-Amber Gradient Pill CTA */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#062463] via-[#3c2d34] to-[#9a4400] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-3.5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#e5d5b8]" />
            <span className="text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
              Role-Based Access
            </span>
            <div className="h-px flex-1 bg-[#e5d5b8]" />
          </div>

          {/* Two-column Portal Highlights */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-start gap-2 rounded-xl border border-[#e7d8be] bg-[#FFFAF0]/90 px-3 py-2 shadow-2xs">
              <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#062463]" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-900">Admin Controls</p>
                <p className="text-[10px] leading-tight text-slate-500">
                  Staff accounts &amp; reports
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[#e7d8be] bg-[#FFFAF0]/90 px-3 py-2 shadow-2xs">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9a4400]" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-900">Attendance</p>
                <p className="text-[10px] leading-tight text-slate-500">
                  Server-timed check-in
                </p>
              </div>
            </div>
          </div>

          {/* Security & First-Login Notice */}
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#FFFAF0]/75 px-3 py-2 text-[10.5px] leading-snug text-slate-600">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <p>
              Accounts are created by an administrator. First-time logins must replace their
              temporary password before accessing the dashboard.
            </p>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-slate-400">
          &copy; {new Date().getFullYear()} LessTaxi Mini HR &amp; Attendance System
        </p>
      </main>
    </div>
  );
}
