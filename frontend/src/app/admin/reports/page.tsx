'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Calendar,
  Clock,
  Download,
  FileBarChart2,
  Loader2,
  Layers,
  User as UserIcon,
} from 'lucide-react';
import { apiRequest, ApiClientError } from '@/lib/api';
import { EmployeesListData, MonthlyReportData, User } from '@/types';
import {
  exportMonthlyReportCsv,
  formatDateLabel,
  formatDurationSeconds,
  formatMonthHeading,
  formatTime,
  getCurrentMonthValue,
} from '@/lib/format';

function ReportsContent() {
  const searchParams = useSearchParams();
  const initialEmployeeId = searchParams.get('employeeId') || '';

  const [employees, setEmployees] = useState<User[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(initialEmployeeId);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue());

  const [report, setReport] = useState<MonthlyReportData | null>(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const res = await apiRequest<EmployeesListData>('/employees?status=all');
        setEmployees(res.employees);
        if (!initialEmployeeId && res.employees.length > 0) {
          setSelectedEmployeeId(res.employees[0]._id);
        }
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Failed to load employees.');
      } finally {
        setLoadingEmployees(false);
      }
    };
    void loadEmployees();
  }, [initialEmployeeId]);

  const fetchReport = useCallback(async () => {
    if (!selectedEmployeeId || !selectedMonth) return;
    setLoadingReport(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        employeeId: selectedEmployeeId,
        month: selectedMonth,
      });
      const res = await apiRequest<MonthlyReportData>(`/reports/attendance?${params.toString()}`);
      setReport(res);
    } catch (err) {
      setReport(null);
      setError(err instanceof ApiClientError ? err.message : 'Failed to load attendance report.');
    } finally {
      setLoadingReport(false);
    }
  }, [selectedEmployeeId, selectedMonth]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Monthly Attendance Report</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review daily work sessions, daily totals, and monthly working hours per employee.
          </p>
        </div>

        {report && (
          <button
            type="button"
            onClick={() => exportMonthlyReportCsv(report)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-amber-600" />
            Export CSV
          </button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end">
          <div className="md:col-span-2">
            <label
              htmlFor="employee-select"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Select Employee
            </label>
            <select
              id="employee-select"
              disabled={loadingEmployees}
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
            >
              {employees.length === 0 ? (
                <option value="">No employees available</option>
              ) : (
                employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.fullName} ({emp.employeeId}) — {emp.department}
                    {emp.isActive ? '' : ' [Deactivated]'}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="month-select"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Select Month
            </label>
            <input
              id="month-select"
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loadingReport ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
        </div>
      ) : report ? (
        <>
          {/* Summary Banner */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <UserIcon className="h-4 w-4 text-slate-400" /> Employee
              </div>
              <p className="mt-2 truncate text-lg font-bold text-slate-900">
                {report.employee.fullName}
              </p>
              <p className="text-xs text-slate-500">
                {report.employee.employeeId} &middot; {report.employee.designation}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Calendar className="h-4 w-4 text-slate-400" /> Days Worked
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {report.summary.totalDaysWorked}
              </p>
              <p className="text-xs text-slate-500">{formatMonthHeading(report.month)}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Layers className="h-4 w-4 text-slate-400" /> Total Sessions
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
                {report.summary.totalSessions}
              </p>
              <p className="text-xs text-slate-500">
                {report.summary.hasOpenSession ? 'Includes 1 active session' : 'All sessions completed'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-900 bg-slate-900 p-5 text-white shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-400">
                <Clock className="h-4 w-4" /> Monthly Total Hours
              </div>
              <p className="mt-2 text-3xl font-bold text-white tabular-nums">
                {report.summary.totalHours} hrs
              </p>
              <p className="text-xs text-slate-300 tabular-nums">
                {report.summary.formattedTotalDuration} total recorded
              </p>
            </div>
          </div>

          {/* Daily Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Daily Attendance Sessions — {formatMonthHeading(report.month)}
              </h2>
              <p className="text-xs text-slate-500">
                Each day lists all recorded work sessions and the combined daily working hours.
              </p>
            </div>

            {report.dailyRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                  <FileBarChart2 className="h-8 w-8" />
                </div>
                <p className="mt-4 text-base font-semibold text-slate-900">
                  No attendance records for {formatMonthHeading(report.month)}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {report.employee.fullName} has no logged check-in sessions during this month.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {report.dailyRecords.map((day) => (
                  <div key={day.workDate} className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {formatDateLabel(day.workDate)}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {day.sessionCount} work session{day.sessionCount === 1 ? '' : 's'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {day.hasOpenSession && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            Active Session
                          </span>
                        )}
                        <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-900 tabular-nums">
                          Daily Total: {day.formattedDuration} ({day.totalHours}h)
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-4 py-2.5">Session</th>
                            <th className="px-4 py-2.5">Check In</th>
                            <th className="px-4 py-2.5">Check Out</th>
                            <th className="px-4 py-2.5 text-right">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {day.sessions.map((session, index) => (
                            <tr key={session._id}>
                              <td className="px-4 py-2.5 font-medium text-slate-700">
                                Session {index + 1}
                              </td>
                              <td className="px-4 py-2.5 text-slate-700 tabular-nums">
                                {formatTime(session.checkInAt)}
                              </td>
                              <td className="px-4 py-2.5 text-slate-700 tabular-nums">
                                {session.checkOutAt ? (
                                  formatTime(session.checkOutAt)
                                ) : (
                                  <span className="font-semibold text-emerald-700">Checked In</span>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                                {session.status === 'CLOSED'
                                  ? formatDurationSeconds(session.durationSeconds)
                                  : 'In Progress'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
        </div>
      }
    >
      <ReportsContent />
    </Suspense>
  );
}
