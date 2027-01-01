import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { AttendanceSession } from '../models/AttendanceSession';
import { ApiError } from '../middleware/errorHandler';
import { formatDuration, formatWorkDate, secondsToHours } from '../utils/date';
import { groupSessionsByDate } from './attendance.controller';

export async function getMonthlyAttendanceReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { employeeId, month } = req.query as { employeeId: string; month: string };

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      throw new ApiError(400, 'Invalid employee identifier.', 'INVALID_ID');
    }

    const employee = await User.findOne({ _id: employeeId, role: 'employee' });
    if (!employee) {
      throw new ApiError(404, 'Selected employee was not found.', 'EMPLOYEE_NOT_FOUND');
    }

    const sessions = await AttendanceSession.find({
      employee: employee._id,
      workDate: { $regex: `^${month}-` },
    }).sort({ workDate: 1, checkInAt: 1 });

    const dailyRecords = groupSessionsByDate(sessions, 'asc');
    const totalDurationSeconds = dailyRecords.reduce((sum, d) => sum + d.totalDurationSeconds, 0);

    res.status(200).json({
      success: true,
      data: {
        employee: employee.toJSON(),
        month,
        summary: {
          totalDaysWorked: dailyRecords.length,
          totalSessions: sessions.length,
          totalDurationSeconds,
          totalHours: secondsToHours(totalDurationSeconds),
          formattedTotalDuration: formatDuration(totalDurationSeconds),
          hasOpenSession: dailyRecords.some((d) => d.hasOpenSession),
        },
        dailyRecords,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminDashboard(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const today = formatWorkDate(new Date());

    const [
      totalEmployees,
      activeEmployees,
      openSessions,
      todaySessions,
      recentEmployees,
    ] = await Promise.all([
      User.countDocuments({ role: 'employee' }),
      User.countDocuments({ role: 'employee', isActive: true }),
      AttendanceSession.find({ status: 'OPEN' })
        .populate('employee', 'employeeId fullName department designation email')
        .sort({ checkInAt: -1 }),
      AttendanceSession.find({ workDate: today })
        .populate('employee', 'employeeId fullName department designation')
        .sort({ checkInAt: -1 }),
      User.find({ role: 'employee' }).sort({ createdAt: -1 }).limit(5),
    ]);

    const todayCompletedSeconds = todaySessions.reduce(
      (sum, s) => sum + (s.status === 'CLOSED' ? s.durationSeconds : 0),
      0
    );

    const uniqueEmployeesToday = new Set(
      todaySessions.map((s) => {
        const emp = s.employee as unknown as { _id?: mongoose.Types.ObjectId } | mongoose.Types.ObjectId;
        return typeof emp === 'object' && '_id' in emp && emp._id ? emp._id.toString() : String(emp);
      })
    ).size;

    res.status(200).json({
      success: true,
      data: {
        workDate: today,
        metrics: {
          totalEmployees,
          activeEmployees,
          inactiveEmployees: totalEmployees - activeEmployees,
          checkedInNow: openSessions.length,
          presentToday: uniqueEmployeesToday,
          todaySessionsCount: todaySessions.length,
          todayCompletedHours: secondsToHours(todayCompletedSeconds),
          todayCompletedFormatted: formatDuration(todayCompletedSeconds),
        },
        activeCheckIns: openSessions.map((s) => s.toJSON()),
        recentTodaySessions: todaySessions.slice(0, 8).map((s) => s.toJSON()),
        recentEmployees: recentEmployees.map((e) => e.toJSON()),
      },
    });
  } catch (err) {
    next(err);
  }
}
