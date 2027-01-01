'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Eye,
  Loader2,
  Pencil,
  Search,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import { apiRequest, ApiClientError } from '@/lib/api';
import { EmployeesListData, User } from '@/types';
import { EmployeeFormModal } from '@/components/EmployeeFormModal';

export default function AdminEmployeesPage() {
  const [data, setData] = useState<EmployeesListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedEmployee, setSelectedEmployee] = useState<User | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchEmployees = useCallback(async () => {
    try {
      setError(null);
      const params = new URLSearchParams();
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (departmentFilter !== 'all') params.set('department', departmentFilter);

      const res = await apiRequest<EmployeesListData>(`/employees?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load employees.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, departmentFilter]);

  useEffect(() => {
    void fetchEmployees();
  }, [fetchEmployees]);

  const openCreateModal = () => {
    setSelectedEmployee(null);
    setModalMode('create');
    setModalOpen(true);
  };

  const openEditModal = (employee: User) => {
    setSelectedEmployee(employee);
    setModalMode('edit');
    setModalOpen(true);
  };

  const handleToggleStatus = async (employee: User) => {
    const actionLabel = employee.isActive ? 'deactivate' : 'reactivate';
    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} ${employee.fullName} (${employee.employeeId})?${
        employee.isActive ? ' They will immediately lose access to their account.' : ''
      }`
    );
    if (!confirmed) return;

    setTogglingId(employee._id);
    try {
      const endpoint = employee.isActive
        ? `/employees/${employee._id}/deactivate`
        : `/employees/${employee._id}/activate`;
      await apiRequest(endpoint, { method: 'PATCH' });
      await fetchEmployees();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : `Failed to ${actionLabel} employee.`);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employee Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, view, edit, and manage employee accounts across the organization.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-slate-800"
        >
          <UserPlus className="h-4 w-4 text-amber-400" />
          Add Employee
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by employee name, ID, or email..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pr-3.5 pl-10 text-sm focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
              {(['all', 'active', 'inactive'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-3 py-1.5 capitalize transition-colors ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {status}
                  {data && (
                    <span className="ml-1.5 text-[11px] text-slate-400">
                      {status === 'all'
                        ? data.summary.total
                        : status === 'active'
                        ? data.summary.active
                        : data.summary.inactive}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {data && data.departments.length > 0 && (
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Filter by department"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-amber-500 focus:outline-none"
              >
                <option value="all">All Departments</option>
                {data.departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Employee Directory Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
          </div>
        ) : !data || data.employees.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
              <Users className="h-8 w-8" />
            </div>
            <p className="mt-4 text-base font-semibold text-slate-900">No employees found</p>
            <p className="mt-1 text-sm text-slate-500">
              {search || statusFilter !== 'all' || departmentFilter !== 'all'
                ? 'Try adjusting your search or filter criteria.'
                : 'Get started by adding your first employee account.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Employee</th>
                  <th className="px-6 py-3.5">Contact</th>
                  <th className="px-6 py-3.5">Department &amp; Role</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.employees.map((employee) => (
                  <tr key={employee._id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-amber-400">
                          {employee.fullName
                            .split(' ')
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/employees/${employee._id}`}
                            className="font-semibold text-slate-900 hover:text-amber-700"
                          >
                            {employee.fullName}
                          </Link>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono">{employee.employeeId}</span>
                            {employee.mustChangePassword && employee.isActive && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                Temp Password
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-slate-700">{employee.email}</p>
                      <p className="text-xs text-slate-500">{employee.phone}</p>
                    </td>

                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-800">{employee.designation}</p>
                      <p className="text-xs text-slate-500">{employee.department}</p>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            employee.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              employee.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {employee.isActive ? 'Active' : 'Deactivated'}
                        </span>
                        {employee.isCheckedIn && (
                          <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                            Checked In
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/employees/${employee._id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          title="View Profile"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(employee)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          title="Edit Employee"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === employee._id}
                          onClick={() => void handleToggleStatus(employee)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 ${
                            employee.isActive
                              ? 'border-red-200 text-red-700 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {togglingId === employee._id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : employee.isActive ? (
                            <UserX className="h-3.5 w-3.5" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          {employee.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EmployeeFormModal
        open={modalOpen}
        mode={modalMode}
        employee={selectedEmployee}
        onClose={() => setModalOpen(false)}
        onSuccess={() => void fetchEmployees()}
      />
    </div>
  );
}
