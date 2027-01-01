import { NextFunction, Request, Response } from 'express';
import { AttendanceSession, IAttendanceSession } from '../models/AttendanceSession';
import { ApiError } from '../middleware/errorHandler';
import {
  calculateDurationSeconds,
  formatDuration,
  formatWorkDate,
  getCurrentMonth,
  secondsToHours,
} from '../utils/date';

interface DailyGroup {
  workDate: string;
  sessionCount: number;
  totalDurationSeconds: number;
  totalHours: number;
  formattedDuration: string;
  hasOpenSession: boolean;
  sessions: unknown[];
}

export function groupSessionsByDate(
  sessions: IAttendanceSession[],
  sortOrder: 'asc' | 'desc' = 'desc'
): DailyGroup[] {
  const map = new Map<string, IAttendanceSession[]>();

  for (const session of sessions) {
    const list = map.get(session.workDate) || [];
    list.push(session);
    map.set(session.workDate, list);
  }

  const dates = Array.from(map.keys()).sort((a, b) =>
    sortOrder === 'asc' ? a.localeCompare(b) : b.localeCompare(a)
  );

  return dates.map((workDate) => {
    const daySessions = (map.get(workDate) || []).sort(
      (a, b) => a.checkInAt.getTime() - b.checkInAt.getTime()
    );

    const totalDurationSeconds = daySessions.reduce(
      (sum, s) => sum + (s.status === 'CLOSED' ? s.durationSeconds : 0),
      0
    );

    return {
      workDate,
      sessionCount: daySessions.length,
      totalDurationSeconds,
      totalHours: secondsToHours(totalDurationSeconds),
      formattedDuration: formatDuration(totalDurationSeconds),
      hasOpenSession: daySessions.some((s) => s.status === 'OPEN'),
      sessions: daySessions.map((s) => s.toJSON()),
    };
  });
}

export async function checkIn(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employeeId = req.user!._id;

    const existingOpen = await AttendanceSession.findOne({
      employee: employeeId,
      status: 'OPEN',
    });

    if (existingOpen) {
      throw new ApiError(
        409,
        'You are already checked in. Please check out before starting a new work session.',
        'ALREADY_CHECKED_IN'
      );
    }

    const now = new Date();
    const workDate = formatWorkDate(now);

    try {
      const session = await AttendanceSession.create({
        employee: employeeId,
        workDate,
        checkInAt: now,
        checkOutAt: null,
        durationSeconds: 0,
        status: 'OPEN',
      });

      res.status(201).json({
        success: true,
        message: 'Checked in successfully.',
        data: {
          session: session.toJSON(),
        },
      });
    } catch (err) {
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: number }).code === 11000) {
        throw new ApiError(
          409,
          'You are already checked in. Please check out before starting a new work session.',
          'ALREADY_CHECKED_IN'
        );
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

export async function checkOut(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employeeId = req.user!._id;

    const openSession = await AttendanceSession.findOne({
      employee: employeeId,
      status: 'OPEN',
    });

    if (!openSession) {
      throw new ApiError(
        409,
        'You do not have an active check-in session. Please check in first.',
        'NOT_CHECKED_IN'
      );
    }

    const now = new Date();
    openSession.checkOutAt = now;
    openSession.durationSeconds = calculateDurationSeconds(openSession.checkInAt, now);
    openSession.status = 'CLOSED';
    await openSession.save();

    res.status(200).json({
      success: true,
      message: 'Checked out successfully.',
      data: {
        session: openSession.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getTodayAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employeeId = req.user!._id;
    const now = new Date();
    const today = formatWorkDate(now);
    const currentMonth = getCurrentMonth(now);

    const [todaySessions, activeSession, monthSessions] = await Promise.all([
      AttendanceSession.find({
        employee: employeeId,
        workDate: today,
      }).sort({ checkInAt: 1 }),
      AttendanceSession.findOne({
        employee: employeeId,
        status: 'OPEN',
      }),
      AttendanceSession.find({
        employee: employeeId,
        workDate: { $regex: `^${currentMonth}-` },
        status: 'CLOSED',
      }).select('durationSeconds workDate'),
    ]);

    const completedSecondsToday = todaySessions.reduce(
      (sum, s) => sum + (s.status === 'CLOSED' ? s.durationSeconds : 0),
      0
    );

    const monthCompletedSeconds = monthSessions.reduce((sum, s) => sum + s.durationSeconds, 0);
    const monthDaysWorked = new Set(monthSessions.map((s) => s.workDate)).size;

    res.status(200).json({
      success: true,
      data: {
        workDate: today,
        serverTime: now.toISOString(),
        isCheckedIn: Boolean(activeSession),
        activeSession: activeSession ? activeSession.toJSON() : null,
        sessions: todaySessions.map((s) => s.toJSON()),
        completedDurationSeconds: completedSecondsToday,
        completedHours: secondsToHours(completedSecondsToday),
        formattedCompletedDuration: formatDuration(completedSecondsToday),
        monthSummary: {
          month: currentMonth,
          totalDurationSeconds: monthCompletedSeconds,
          totalHours: secondsToHours(monthCompletedSeconds),
          formattedDuration: formatDuration(monthCompletedSeconds),
          daysWorked: monthDaysWorked,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAttendanceHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employeeId = req.user!._id;
    const { month } = req.query as { month?: string };

    const filter: Record<string, unknown> = { employee: employeeId };
    if (month) {
      filter.workDate = { $regex: `^${month}-` };
    }

    const sessions = await AttendanceSession.find(filter)
      .sort({ workDate: -1, checkInAt: 1 })
      .limit(month ? 500 : 120);

    const days = groupSessionsByDate(sessions, 'desc');
    const totalDurationSeconds = days.reduce((sum, d) => sum + d.totalDurationSeconds, 0);

    res.status(200).json({
      success: true,
      data: {
        month: month || null,
        days,
        summary: {
          totalDays: days.length,
          totalSessions: sessions.length,
          totalDurationSeconds,
          totalHours: secondsToHours(totalDurationSeconds),
          formattedDuration: formatDuration(totalDurationSeconds),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
