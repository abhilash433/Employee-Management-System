'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  FileBarChart2,
  Hash,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Phone,
  UserCheck,
  UserX,
} from 'lucide-react';
import { apiRequest, ApiClientError } from '@/lib/api';
import { EmployeeProfileData } from '@/types';
import {
  formatDateLabel,
  formatDateTime,
  formatDurationSeconds,
  formatShortTime,
} from '@/lib/format';
import { EmployeeFormModal } from '@/components/EmployeeFormModal';

export default function EmployeeProfilePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [data, setData] = useState<EmployeeProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [resetPasswordBanner, setResetPasswordBanner] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      const res = await apiRequest<EmployeeProfileData>(`/employees/${id}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load employee profile.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleToggleStatus = async () => {
    if (!data) return;
    const emp = data.employee;
    const verb = emp.isActive ? 'deactivate' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${verb} ${emp.fullName}?`)) return;

    setActionBusy(true);
    try {
      await apiRequest(`/employees/${emp._id}/${emp.isActive ? 'deactivate' : 'activate'}`, {
        method: 'PATCH',
      });
      await loadProfile();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : `Failed to ${verb} employee.`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!data) return;
    if (
      !window.confirm(
        `Generate a new temporary password for ${data.employee.fullName}? Their current sessions will be logged out.`
      )
    ) {
      return;
    }

    setActionBusy(true);
    try {
      const res = await apiRequest<{ temporaryPassword: string }>(
        `/employees/${data.employee._id}/reset-password`,
        { method: 'POST' }
      );
      setResetPasswordBanner(res.temporaryPassword);
      await loadProfile();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to reset password.');
    } finally {
      setActionBusy(false);
    }
  };

  const copyTempPassword = async () => {
    if (!resetPasswordBanner) return;
    await navigator.clipboard.writeText(resetPasswordBanner);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/employees"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Employees
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error || 'Employee record not found.'}
        </div>
      </div>
    );
  }

  const { employee, attendanceSummary, recentSessions } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/employees"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Employee Directory
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{employee.fullName}</h1>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                employee.isActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {employee.isActive ? 'Active' : 'Deactivated'}
            </span>
            {attendanceSummary.isCheckedIn && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                Currently Checked In
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/admin/reports?employeeId=${employee._id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileBarChart2 className="h-4 w-4 text-amber-600" />
            Attendance Report
          </Link>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handleResetPassword()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Reset Password
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handleToggleStatus()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50 ${
              employee.isActive
                ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            {employee.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
            {employee.isActive ? 'Deactivate' : 'Reactivate'}
          </button>
        </div>
      </div>

      {resetPasswordBanner && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-amber-950">New Temporary Password Generated</p>
            <p className="text-xs text-amber-800">
              Share this securely. The employee must change it on their next login:{' '}
              <code className="ml-1 rounded bg-white px-2 py-0.5 font-mono font-bold text-slate-900">
                {resetPasswordBanner}
              </code>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyTempPassword()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Password'}
          </button>
        </div>
      )}

      {/* Profile Details & Attendance Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Employee Profile Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">Employee Information</h2>
          <p className="text-xs text-slate-500">Basic account and organizational details</p>

          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Hash className="h-3.5 w-3.5" /> Employee ID
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-slate-900">{employee.employeeId}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Mail className="h-3.5 w-3.5" /> Email Address
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">{employee.email}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Phone className="h-3.5 w-3.5" /> Phone Number
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">{employee.phone}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Building2 className="h-3.5 w-3.5" /> Department
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">{employee.department}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Briefcase className="h-3.5 w-3.5" /> Designation
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">{employee.designation}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-3.5 w-3.5" /> Last Login
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatDateTime(employee.lastLoginAt)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span>
              Password status:{' '}
              <strong className={employee.mustChangePassword ? 'text-amber-700' : 'text-emerald-700'}>
                {employee.mustChangePassword ? 'Temporary (Change Required)' : 'Personal Password Set'}
              </strong>
            </span>
            <span>&middot;</span>
            <span>Account created: {formatDateTime(employee.createdAt)}</span>
          </div>
        </div>

        {/* Monthly Attendance Summary Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">This Month ({attendanceSummary.currentMonth})</h2>
          </div>

          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-slate-900 p-4 text-white">
              <p className="text-xs font-medium text-slate-300">Total Hours Worked</p>
              <p className="mt-1 text-3xl font-bold text-amber-400 tabular-nums">
                {attendanceSummary.currentMonthHours}h
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {attendanceSummary.currentMonthFormatted} across {attendanceSummary.currentMonthSessions} session
                {attendanceSummary.currentMonthSessions === 1 ? '' : 's'}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm">
              <span className="text-slate-500">All-Time Sessions</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {attendanceSummary.totalSessionsAllTime}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Attendance Sessions */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Attendance Sessions</h2>
            <p className="text-xs text-slate-500">Latest recorded sessions for {attendanceSummary.currentMonth}</p>
          </div>
          <Link
            href={`/admin/reports?employeeId=${employee._id}`}
            className="text-xs font-semibold text-amber-700 hover:text-amber-900"
          >
            View Full Monthly Report &rarr;
          </Link>
        </div>

        {recentSessions.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No attendance sessions recorded for this employee in {attendanceSummary.currentMonth}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Check In</th>
                  <th className="px-6 py-3">Check Out</th>
                  <th className="px-6 py-3">Duration</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSessions.map((session) => (
                  <tr key={session._id}>
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {formatDateLabel(session.workDate)}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                      {formatShortTime(session.checkInAt)}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                      {session.checkOutAt ? formatShortTime(session.checkOutAt) : '—'}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-slate-800 tabular-nums">
                      {session.status === 'CLOSED'
                        ? formatDurationSeconds(session.durationSeconds)
                        : 'In progress'}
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

      <EmployeeFormModal
        open={editOpen}
        mode="edit"
        employee={employee}
        onClose={() => setEditOpen(false)}
        onSuccess={() => void loadProfile()}
      />
    </div>
  );
}
