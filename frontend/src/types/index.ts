export type UserRole = 'admin' | 'employee';

export interface User {
  _id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: UserRole;
  mustChangePassword: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
  passwordChangedAt: string | null;
  deactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isCheckedIn?: boolean;
  activeCheckInAt?: string | null;
}

export interface AttendanceSession {
  _id: string;
  employee: string | Pick<User, '_id' | 'employeeId' | 'fullName' | 'department' | 'designation' | 'email'>;
  workDate: string;
  checkInAt: string;
  checkOutAt: string | null;
  durationSeconds: number;
  status: 'OPEN' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
}

export interface DailyAttendanceGroup {
  workDate: string;
  sessionCount: number;
  totalDurationSeconds: number;
  totalHours: number;
  formattedDuration: string;
  hasOpenSession: boolean;
  sessions: AttendanceSession[];
}

export interface TodayAttendanceData {
  workDate: string;
  serverTime: string;
  isCheckedIn: boolean;
  activeSession: AttendanceSession | null;
  sessions: AttendanceSession[];
  completedDurationSeconds: number;
  completedHours: number;
  formattedCompletedDuration: string;
  monthSummary: {
    month: string;
    totalDurationSeconds: number;
    totalHours: number;
    formattedDuration: string;
    daysWorked: number;
  };
}

export interface AttendanceHistoryData {
  month: string | null;
  days: DailyAttendanceGroup[];
  summary: {
    totalDays: number;
    totalSessions: number;
    totalDurationSeconds: number;
    totalHours: number;
    formattedDuration: string;
  };
}

export interface MonthlyReportData {
  employee: User;
  month: string;
  summary: {
    totalDaysWorked: number;
    totalSessions: number;
    totalDurationSeconds: number;
    totalHours: number;
    formattedTotalDuration: string;
    hasOpenSession: boolean;
  };
  dailyRecords: DailyAttendanceGroup[];
}

export interface AdminDashboardData {
  workDate: string;
  metrics: {
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
    checkedInNow: number;
    presentToday: number;
    todaySessionsCount: number;
    todayCompletedHours: number;
    todayCompletedFormatted: string;
  };
  activeCheckIns: AttendanceSession[];
  recentTodaySessions: AttendanceSession[];
  recentEmployees: User[];
}

export interface EmployeesListData {
  employees: User[];
  summary: {
    total: number;
    active: number;
    inactive: number;
    filtered: number;
  };
  departments: string[];
}

export interface EmployeeProfileData {
  employee: User;
  attendanceSummary: {
    isCheckedIn: boolean;
    activeSession: AttendanceSession | null;
    currentMonth: string;
    currentMonthHours: number;
    currentMonthFormatted: string;
    currentMonthSessions: number;
    totalSessionsAllTime: number;
  };
  recentSessions: AttendanceSession[];
}
