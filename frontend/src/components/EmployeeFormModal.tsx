'use client';

import React, { useEffect, useState } from 'react';
import { X, Loader2, RefreshCw, Copy, Check, KeyRound } from 'lucide-react';
import { apiRequest, ApiClientError } from '@/lib/api';
import { User } from '@/types';

interface EmployeeFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  employee?: User | null;
  onClose: () => void;
  onSuccess: () => void;
}

const DEPARTMENTS = [
  'Engineering',
  'Operations',
  'Customer Support',
  'Finance',
  'Human Resources',
  'Marketing',
  'Product',
  'Sales',
];

function generateClientPreviewPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const nums = '23456789';
  const syms = '@#$%&!';
  const all = upper + lower + nums + syms;
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  const chars = [pick(upper), pick(lower), pick(nums), pick(syms)];
  for (let i = 0; i < 8; i++) chars.push(pick(all));
  return chars.sort(() => Math.random() - 0.5).join('');
}

export function EmployeeFormModal({
  open,
  mode,
  employee,
  onClose,
  onSuccess,
}: EmployeeFormModalProps) {
  const [employeeId, setEmployeeId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [designation, setDesignation] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Shown after creating an employee so admin can copy credentials
  const [createdCredentials, setCreatedCredentials] = useState<{
    employee: User;
    temporaryPassword: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    setCreatedCredentials(null);
    setCopied(false);

    if (mode === 'edit' && employee) {
      setEmployeeId(employee.employeeId);
      setFullName(employee.fullName);
      setEmail(employee.email);
      setPhone(employee.phone);
      setDepartment(employee.department);
      setDesignation(employee.designation);
      setTemporaryPassword('');
    } else {
      setEmployeeId('');
      setFullName('');
      setEmail('');
      setPhone('');
      setDepartment('Engineering');
      setDesignation('');
      setTemporaryPassword(generateClientPreviewPassword());
    }
  }, [open, mode, employee]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      if (mode === 'create') {
        const result = await apiRequest<{ employee: User; temporaryPassword: string }>(
          '/employees',
          {
            method: 'POST',
            body: {
              employeeId: employeeId.trim() || undefined,
              fullName,
              email,
              phone,
              department,
              designation,
              temporaryPassword: temporaryPassword.trim() || undefined,
            },
          }
        );
        setCreatedCredentials(result);
        onSuccess();
      } else if (employee) {
        await apiRequest<{ employee: User }>(`/employees/${employee._id}`, {
          method: 'PUT',
          body: {
            employeeId,
            fullName,
            email,
            phone,
            department,
            designation,
          },
        });
        onSuccess();
        onClose();
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        if (err.details) {
          const map: Record<string, string> = {};
          err.details.forEach((d) => {
            if (d.field) map[d.field] = d.message;
          });
          setFieldErrors(map);
        }
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    const text = `LessTaxi HR Login Credentials\nName: ${createdCredentials.employee.fullName}\nEmployee ID: ${createdCredentials.employee.employeeId}\nEmail: ${createdCredentials.employee.email}\nTemporary Password: ${createdCredentials.temporaryPassword}\n(You will be required to change this password on your first login.)`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {createdCredentials
                ? 'Employee Account Created'
                : mode === 'create'
                ? 'Add New Employee'
                : 'Edit Employee Record'}
            </h2>
            <p className="text-xs text-slate-500">
              {createdCredentials
                ? 'Share these one-time login credentials securely with the employee.'
                : mode === 'create'
                ? 'Create an employee account with a temporary password.'
                : `Updating profile for ${employee?.employeeId}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {createdCredentials ? (
          <div className="p-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-emerald-950">
                    {createdCredentials.employee.fullName} ({createdCredentials.employee.employeeId})
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-800">
                    The employee will be forced to change this temporary password after their first successful login.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-lg bg-white p-3.5 text-sm shadow-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Email</span>
                  <span className="font-medium text-slate-900">{createdCredentials.employee.email}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Temporary Password</span>
                  <code className="rounded bg-amber-50 px-2 py-0.5 font-mono text-sm font-bold text-amber-800">
                    {createdCredentials.temporaryPassword}
                  </code>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => void handleCopyCredentials()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Credentials'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Nimali Perera"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Employee ID {mode === 'create' ? '(Auto if blank)' : '*'}
                </label>
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
                  placeholder="e.g. EMP-005"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                />
                {fieldErrors.employeeId && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.employeeId}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@lesstaxi.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Department *
                </label>
                <input
                  list="department-options"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Engineering"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                />
                <datalist id="department-options">
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept} />
                  ))}
                </datalist>
                {fieldErrors.department && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.department}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Designation *
                </label>
                <input
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Software Engineer"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                />
                {fieldErrors.designation && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.designation}</p>
                )}
              </div>
            </div>

            {mode === 'create' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                    Temporary Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setTemporaryPassword(generateClientPreviewPassword())}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate
                  </button>
                </div>
                <input
                  type="text"
                  value={temporaryPassword}
                  onChange={(e) => setTemporaryPassword(e.target.value)}
                  placeholder="Leave blank to auto-generate on server"
                  className="mt-2 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-amber-800">
                  Employee must replace this temporary password immediately after their first login.
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'create' ? 'Create Employee' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
