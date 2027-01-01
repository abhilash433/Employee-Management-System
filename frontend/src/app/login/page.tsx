'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, Clock, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/api';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="relative flex flex-col justify-between bg-slate-900 px-8 py-10 text-white lg:w-[46%] lg:px-14 lg:py-14">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-lg font-extrabold text-slate-950 shadow-md">
            LT
          </div>
          <div>
            <p className="text-base font-bold tracking-wider text-white">LESSTAXI</p>
            <p className="text-xs font-medium text-amber-400">HR &amp; Attendance Portal</p>
          </div>
        </div>

        <div className="my-10 lg:my-0">
          <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            Workforce Operations Platform
          </span>
          <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Manage teams and record working hours with confidence.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            A streamlined, role-protected HR workspace where administrators manage employee records
            and monthly reports while employees securely check in and out across multiple daily
            sessions.
          </p>

          <div className="mt-8 grid max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-4">
              <Users className="h-5 w-5 text-amber-400" />
              <p className="mt-2 text-sm font-semibold text-white">Admin Controls</p>
              <p className="mt-1 text-xs text-slate-400">
                Create accounts, generate temporary passwords, and review monthly hours.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-4">
              <Clock className="h-5 w-5 text-amber-400" />
              <p className="mt-2 text-sm font-semibold text-white">Accurate Attendance</p>
              <p className="mt-1 text-xs text-slate-400">
                Server-recorded timestamps with support for multiple sessions per day.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          &copy; {new Date().getFullYear()} LessTaxi Mini HR &amp; Attendance System
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 px-6 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Sign in to your account</h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Use the credentials provided by your administrator.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@lesstaxi.com"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 transition-colors focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-10 text-sm text-slate-900 transition-colors focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                New employee accounts are created exclusively by an administrator. If you are logging
                in with a temporary password, you will be prompted to set a personal password.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
