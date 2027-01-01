'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  LogIn,
  LogOut as LogOutIcon,
  Timer,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiClientError } from '@/lib/api';
import { AttendanceHistoryData, TodayAttendanceData } from '@/types';
import {
  formatDateLabel,
  formatDurationSeconds,
  formatLiveTimer,
  formatMonthHeading,
  formatTime,
  getCurrentMonthValue,
} from '@/lib/format';

export default function EmployeeAttendancePage() {
  const { user } = useAuth();

  const [todayData, setTodayData] = useState<TodayAttendanceData | null>(null);
  const [historyData, setHistoryData] = useState<AttendanceHistoryData | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue());

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Tick every second for the live clock and active session timer
  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const loadToday = useCallback(async () => {
    const data = await apiRequest<TodayAttendanceData>('/attendance/today');
    setTodayData(data);
  }, []);

  const loadHistory = useCallback(async (month: string) => {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    const data = await apiRequest<AttendanceHistoryData>(`/attendance/history${query}`);
    setHistoryData(data);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      setError(null);
      await Promise.all([loadToday(), loadHistory(selectedMonth)]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load attendance data.');
    } finally {
      setLoading(false);
    }
  }, [loadToday, loadHistory, selectedMonth]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleCheckIn = async () => {
    setActionLoading(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/attendance/check-in', { method: 'POST' });
      setFeedback('Checked in! Your work session has started.');
      await Promise.all([loadToday(), loadHistory(selectedMonth)]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to check in.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    setError(null);
    setFeedback(null);
    try {
      await apiRequest('/attendance/check-out', { method: 'POST' });
      setFeedback('Checked out! Your work session has been saved.');
      await Promise.all([loadToday(), loadHistory(selectedMonth)]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to check out.');
    } finally {
      setActionLoading(false);
    }
  };

  const activeElapsedSeconds = todayData?.activeSession
    ? Math.max(0, Math.floor((nowMs - new Date(todayData.activeSession.checkInAt).getTime()) / 1000))
    : 0;

  const liveTodayTotalSeconds = (todayData?.completedDurationSeconds || 0) + activeElapsedSeconds;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user?.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.designation} &middot; {user?.department} ({user?.employeeId})
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-lg font-bold text-slate-900 tabular-nums">
            {new Date(nowMs).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </p>
          <p className="text-xs text-slate-500">
            {todayData ? formatDateLabel(todayData.workDate) : ''}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {feedback}
        </div>
      )}

      {/* Primary Attendance Action Card */}
      {todayData && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                    todayData.isCheckedIn
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      todayData.isCheckedIn ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  {todayData.isCheckedIn ? 'Currently Checked In' : 'Not Checked In'}
                </span>

                <h2 className="mt-4 text-xl font-bold">
                  {todayData.isCheckedIn
                    ? 'Active Work Session in Progress'
                    : 'Ready to Start a Work Session?'}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {todayData.isCheckedIn && todayData.activeSession
                    ? `Checked in at ${formatTime(todayData.activeSession.checkInAt)}. Timestamps are recorded securely on the server.`
                    : 'You can record multiple sessions in a single day (e.g., morning and evening shifts).'}
                </p>
              </div>

              {todayData.isCheckedIn && (
                <div className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Current Session
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums">
                    {formatLiveTimer(activeElapsedSeconds)}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={actionLoading || todayData.isCheckedIn}
                onClick={() => void handleCheckIn()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
              >
                {actionLoading && !todayData.isCheckedIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                Check In
              </button>

              <button
                type="button"
                disabled={actionLoading || !todayData.isCheckedIn}
                onClick={() => void handleCheckOut()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
              >
                {actionLoading && todayData.isCheckedIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOutIcon className="h-4 w-4" />
                )}
                Check Out
              </button>
            </div>
          </div>

          {/* Summary Side Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Today&apos;s Total
                </p>
                <Timer className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {formatDurationSeconds(liveTodayTotalSeconds)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {todayData.sessions.length} session{todayData.sessions.length === 1 ? '' : 's'} recorded today
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {formatMonthHeading(todayData.monthSummary.month)}
                </p>
                <Calendar className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {todayData.monthSummary.totalHours} hrs
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {todayData.monthSummary.formattedDuration} across {todayData.monthSummary.daysWorked} day
                {todayData.monthSummary.daysWorked === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Today's Sessions */}
      {todayData && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">Today&apos;s Attendance Activity</h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {formatDateLabel(todayData.workDate)}
            </span>
          </div>

          {todayData.sessions.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              You haven&apos;t checked in yet today. Click <strong>Check In</strong> above to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Session</th>
                    <th className="px-6 py-3">Check In</th>
                    <th className="px-6 py-3">Check Out</th>
                    <th className="px-6 py-3">Duration</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todayData.sessions.map((session, idx) => (
                    <tr key={session._id}>
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        Session {idx + 1}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700 tabular-nums">
                        {formatTime(session.checkInAt)}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700 tabular-nums">
                        {session.checkOutAt ? formatTime(session.checkOutAt) : '—'}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-900 tabular-nums">
                        {session.status === 'CLOSED'
                          ? formatDurationSeconds(session.durationSeconds)
                          : formatLiveTimer(activeElapsedSeconds)}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            session.status === 'OPEN'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {session.status === 'OPEN' ? 'Active' : 'Completed'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Attendance History */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Attendance History</h2>
              <p className="text-xs text-slate-500">
                {historyData
                  ? `${historyData.summary.totalDays} day(s) · ${historyData.summary.totalHours} hrs (${historyData.summary.formattedDuration})`
                  : 'Your recorded daily sessions'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="history-month" className="text-xs font-semibold text-slate-500">
              Month:
            </label>
            <input
              id="history-month"
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        {!historyData || historyData.days.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No attendance history recorded for {formatMonthHeading(selectedMonth)}.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {historyData.days.map((day) => (
              <div key={day.workDate} className="px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{formatDateLabel(day.workDate)}</p>
                    <p className="text-xs text-slate-500">
                      {day.sessionCount} session{day.sessionCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800 tabular-nums">
                    Total: {day.formattedDuration} ({day.totalHours}h)
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {day.sessions.map((session, idx) => (
                    <div
                      key={session._id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">Session {idx + 1}</p>
                        <p className="mt-0.5 text-slate-500 tabular-nums">
                          {formatTime(session.checkInAt)} &rarr;{' '}
                          {session.checkOutAt ? formatTime(session.checkOutAt) : 'Active'}
                        </p>
                      </div>
                      <span
                        className={`font-semibold tabular-nums ${
                          session.status === 'OPEN' ? 'text-emerald-700' : 'text-slate-700'
                        }`}
                      >
                        {session.status === 'CLOSED'
                          ? formatDurationSeconds(session.durationSeconds)
                          : 'Active'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
