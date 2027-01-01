'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Clock,
  FileBarChart2,
  Loader2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiRequest, ApiClientError } from '@/lib/api';
import { AdminDashboardData } from '@/types';
import { formatDateLabel, formatDurationSeconds, formatShortTime } from '@/lib/format';
import { EmployeeFormModal } from '@/components/EmployeeFormModal';

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      const res = await apiRequest<AdminDashboardData>('/reports/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Workforce overview for {data ? formatDateLabel(data.workDate) : 'today'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <FileBarChart2 className="h-4 w-4 text-slate-500" />
            Monthly Reports
          </Link>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-slate-800"
          >
            <UserPlus className="h-4 w-4 text-amber-400" />
            Add Employee
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Employees
                </p>
                <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
                {data.metrics.totalEmployees}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {data.metrics.activeEmployees} active &middot; {data.metrics.inactiveEmployees} inactive
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Checked In Now
                </p>
                <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                  <Activity className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-emerald-700 tabular-nums">
                {data.metrics.checkedInNow}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {data.metrics.presentToday} employee{data.metrics.presentToday === 1 ? '' : 's'} active today
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Sessions Today
                </p>
                <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                  <UserCheck className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
                {data.metrics.todaySessionsCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across all employees today</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Completed Hours Today
                </p>
                <div className="rounded-lg bg-blue-100 p-2 text-blue-700">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
                {data.metrics.todayCompletedHours}h
              </p>
              <p className="mt-1 text-xs text-slate-500">{data.metrics.todayCompletedFormatted} logged</p>
            </div>
          </div>

          {/* Two-Column Activity Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Currently Checked In */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Currently Checked In</h2>
                  <p className="text-xs text-slate-500">Employees with an active work session</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {data.activeCheckIns.length} live
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {data.activeCheckIns.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-500">
                    No employees are currently checked in.
                  </div>
                ) : (
                  data.activeCheckIns.map((session) => {
                    const emp = typeof session.employee === 'object' ? session.employee : null;
                    return (
                      <div key={session._id} className="flex items-center justify-between px-6 py-3.5">
                        <div className="min-w-0">
                          <Link
                            href={emp ? `/admin/employees/${emp._id}` : '/admin/employees'}
                            className="truncate text-sm font-semibold text-slate-900 hover:text-amber-700"
                          >
                            {emp?.fullName || 'Employee'}
                          </Link>
                          <p className="truncate text-xs text-slate-500">
                            {emp?.employeeId} &middot; {emp?.department}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                            Since {formatShortTime(session.checkInAt)}
                          </p>
                          <p className="text-[11px] text-slate-400">Active session</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Today's Recent Activity */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Today&apos;s Attendance Activity</h2>
                  <p className="text-xs text-slate-500">Latest check-ins and completed sessions</p>
                </div>
                <Link
                  href="/admin/reports"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
                >
                  Full Report <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {data.recentTodaySessions.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-500">
                    No attendance sessions recorded today yet.
                  </div>
                ) : (
                  data.recentTodaySessions.map((session) => {
                    const emp = typeof session.employee === 'object' ? session.employee : null;
                    return (
                      <div key={session._id} className="flex items-center justify-between px-6 py-3.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {emp?.fullName || 'Employee'}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {formatShortTime(session.checkInAt)} &rarr;{' '}
                            {session.checkOutAt ? formatShortTime(session.checkOutAt) : 'In Progress'}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                            session.status === 'OPEN'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {session.status === 'OPEN'
                            ? 'Checked In'
                            : formatDurationSeconds(session.durationSeconds)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Recently Added Employees */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Recent Employee Accounts</h2>
                <p className="text-xs text-slate-500">Quick access to employee directory</p>
              </div>
              <Link
                href="/admin/employees"
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
              >
                Manage All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Employee</th>
                    <th className="px-6 py-3">Department</th>
                    <th className="px-6 py-3">Designation</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentEmployees.map((emp) => (
                    <tr key={emp._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <Link
                          href={`/admin/employees/${emp._id}`}
                          className="font-semibold text-slate-900 hover:text-amber-700"
                        >
                          {emp.fullName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {emp.employeeId} &middot; {emp.email}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">{emp.department}</td>
                      <td className="px-6 py-3.5 text-slate-600">{emp.designation}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            emp.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {emp.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <EmployeeFormModal
        open={addModalOpen}
        mode="create"
        onClose={() => setAddModalOpen(false)}
        onSuccess={() => void loadDashboard()}
      />
    </div>
  );
}
