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
    <div className="relative flex min-h-screen flex-col bg-white text-slate-900">
      {/* Top Hero Banner with seamless white fade */}
      <div className="relative h-60 w-full overflow-hidden sm:h-72 lg:h-80">
        <img
          src="/images/login-hero.jpg"
          alt="LessTaxi team collaborating in a bright modern workspace"
          className="h-full w-full object-cover object-[center_32%]"
        />
        {/* Subtle airy veil & smooth bottom fade into white */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/5 via-white/15 to-white"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/95 to-transparent"
        />

        {/* Brand Badge in top-left */}
        <div className="absolute top-5 left-5 sm:top-6 sm:left-8">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/80 bg-white/85 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-extrabold text-amber-400">
              LT
            </span>
            <div className="leading-tight">
              <p className="text-xs font-bold tracking-wider text-slate-900">LESSTAXI</p>
              <p className="text-[10px] font-semibold text-amber-700">HR &amp; Attendance Portal</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Centered Content */}
      <main className="relative z-10 -mt-10 flex flex-1 flex-col items-center px-4 pb-12 sm:-mt-12 sm:px-6">
        {/* Centered Header */}
        <div className="max-w-md text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-[2.15rem]">
            Welcome Back
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            Sign in to access your LessTaxi HR &amp; Attendance dashboard and continue where you
            left off.
          </p>
        </div>

        {/* Frosted Soft-Blue Login Card */}
        <div className="mt-7 w-full max-w-[440px] rounded-[26px] border border-[#dce4fb] bg-[#eff3fe] p-6 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Address */}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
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
                  className="w-full rounded-xl border border-[#e0e6f8] bg-[#f7f9ff] py-3 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#1e3a8a] focus:bg-white focus:ring-2 focus:ring-[#1e3a8a]/15 focus:outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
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
                  className="w-full rounded-xl border border-[#e0e6f8] bg-[#f7f9ff] py-3 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#1e3a8a] focus:bg-white focus:ring-2 focus:ring-[#1e3a8a]/15 focus:outline-none"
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
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                <p>
                  Contact your LessTaxi Administrator to reset your password and receive a new
                  one-time temporary password.
                </p>
              </div>
            )}

            {/* Signature Navy-to-Amber Gradient Pill CTA */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#062463] via-[#3c2d34] to-[#9a4400] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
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
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#d8e0f5]" />
            <span className="text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
              Role-Based Access
            </span>
            <div className="h-px flex-1 bg-[#d8e0f5]" />
          </div>

          {/* Two-column Portal Highlights matching the reference card footer */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#dce4fb] bg-white/90 px-3.5 py-2.5 shadow-2xs">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#062463]" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">Admin Controls</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                  Manage staff accounts &amp; monthly reports
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#dce4fb] bg-white/90 px-3.5 py-2.5 shadow-2xs">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#9a4400]" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">Accurate Attendance</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                  Server-timed multi-session check-in
                </p>
              </div>
            </div>
          </div>

          {/* Security & First-Login Notice */}
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <p>
              Employee accounts are created exclusively by an administrator. First-time logins with
              a temporary password must set a personal password before accessing the dashboard.
            </p>
          </div>
        </div>

        <p className="mt-8 text-xs text-slate-400">
          &copy; {new Date().getFullYear()} LessTaxi Mini HR &amp; Attendance System
        </p>
      </main>
    </div>
  );
}
