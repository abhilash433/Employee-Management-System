import { MonthlyReportData } from '@/types';

export function formatTime(isoString: string | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatShortTime(isoString: string | null): string {
  if (!isoString) return 'Active';
  const date = new Date(isoString);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateLabel(workDate: string): string {
  const [year, month, day] = workDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(isoString: string | null): string {
  if (!isoString) return 'Never';
  const date = new Date(isoString);
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

export function formatLiveTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function getCurrentMonthValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthHeading(monthValue: string): string {
  const [year, month] = monthValue.split('-').map(Number);
  if (!year || !month) return monthValue;
  return new Date(year, month - 1, 1).toLocaleDateString([], {
    month: 'long',
    year: 'numeric',
  });
}

export function exportMonthlyReportCsv(report: MonthlyReportData): void {
  const rows: string[][] = [
    ['Employee ID', report.employee.employeeId],
    ['Employee Name', report.employee.fullName],
    ['Department', report.employee.department],
    ['Designation', report.employee.designation],
    ['Report Month', report.month],
    ['Total Days Worked', String(report.summary.totalDaysWorked)],
    ['Total Sessions', String(report.summary.totalSessions)],
    ['Total Hours Worked', `${report.summary.totalHours} hrs (${report.summary.formattedTotalDuration})`],
    [],
    ['Date', 'Session #', 'Check In', 'Check Out', 'Session Duration', 'Daily Total Hours'],
  ];

  for (const day of report.dailyRecords) {
    day.sessions.forEach((session, idx) => {
      rows.push([
        day.workDate,
        `Session ${idx + 1}`,
        new Date(session.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        session.checkOutAt
          ? new Date(session.checkOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          : 'In Progress',
        session.status === 'CLOSED' ? formatDurationSeconds(session.durationSeconds) : 'Active',
        idx === 0 ? `${day.totalHours} hrs (${day.formattedDuration})` : '',
      ]);
    });
  }

  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `attendance-${report.employee.employeeId}-${report.month}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
