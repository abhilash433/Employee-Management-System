import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { AttendanceSession } from '../models/AttendanceSession';
import { ApiError } from '../middleware/errorHandler';
import { generateTemporaryPassword, hashPassword } from '../utils/password';
import { calculateDurationSeconds, formatDuration, getCurrentMonth, secondsToHours } from '../utils/date';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function generateNextEmployeeId(): Promise<string> {
  const existing = await User.find({ employeeId: /^EMP-\d+$/ })
    .select('employeeId')
    .lean();

  let maxNumber = 0;
  for (const doc of existing) {
    const num = Number(doc.employeeId.replace('EMP-', ''));
    if (!Number.isNaN(num) && num > maxNumber) {
      maxNumber = num;
    }
  }

  let candidateNumber = maxNumber + 1;
  while (true) {
    const candidate = `EMP-${String(candidateNumber).padStart(3, '0')}`;
    const exists = await User.exists({ employeeId: candidate });
    if (!exists) {
      return candidate;
    }
    candidateNumber += 1;
  }
}

export async function listEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { search, status, department } = req.query as {
      search?: string;
      status?: 'all' | 'active' | 'inactive';
      department?: string;
    };

    const filter: Record<string, unknown> = { role: 'employee' };

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (department && department !== 'all') {
      filter.department = department;
    }

    if (search && search.trim().length > 0) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ fullName: regex }, { employeeId: regex }, { email: regex }];
    }

    const [employees, totalCount, activeCount, departments, openSessions] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }),
      User.countDocuments({ role: 'employee' }),
      User.countDocuments({ role: 'employee', isActive: true }),
      User.distinct('department', { role: 'employee' }),
      AttendanceSession.find({ status: 'OPEN' }).select('employee checkInAt').lean(),
    ]);

    const openSessionMap = new Map(
      openSessions.map((session) => [session.employee.toString(), session.checkInAt])
    );

    const enrichedEmployees = employees.map((emp) => ({
      ...emp.toJSON(),
      isCheckedIn: openSessionMap.has(emp._id.toString()),
      activeCheckInAt: openSessionMap.get(emp._id.toString()) || null,
    }));

    res.status(200).json({
      success: true,
      data: {
        employees: enrichedEmployees,
        summary: {
          total: totalCount,
          active: activeCount,
          inactive: totalCount - activeCount,
          filtered: enrichedEmployees.length,
        },
        departments: departments.sort(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      employeeId,
      fullName,
      email,
      phone,
      department,
      designation,
      temporaryPassword,
    } = req.body as {
      employeeId?: string;
      fullName: string;
      email: string;
      phone: string;
      department: string;
      designation: string;
      temporaryPassword?: string;
    };

    const normalizedEmail = email.toLowerCase();
    const existingEmail = await User.exists({ email: normalizedEmail });
    if (existingEmail) {
      throw new ApiError(409, 'An account with this email address already exists.', 'EMAIL_EXISTS');
    }

    const finalEmployeeId =
      employeeId && employeeId.trim().length > 0
        ? employeeId.trim().toUpperCase()
        : await generateNextEmployeeId();

    const existingEmployeeId = await User.exists({ employeeId: finalEmployeeId });
    if (existingEmployeeId) {
      throw new ApiError(409, `Employee ID "${finalEmployeeId}" is already in use.`, 'EMPLOYEE_ID_EXISTS');
    }

    const plainTempPassword =
      temporaryPassword && temporaryPassword.trim().length > 0
        ? temporaryPassword.trim()
        : generateTemporaryPassword(12);

    const passwordHash = await hashPassword(plainTempPassword);

    const employee = await User.create({
      employeeId: finalEmployeeId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      department: department.trim(),
      designation: designation.trim(),
      role: 'employee',
      passwordHash,
      mustChangePassword: true,
      isActive: true,
      createdBy: req.user?._id || null,
    });

    res.status(201).json({
      success: true,
      message: 'Employee account created successfully.',
      data: {
        employee: employee.toJSON(),
        temporaryPassword: plainTempPassword,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getEmployeeById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, 'Invalid employee ID.', 'INVALID_ID');
    }

    const employee = await User.findOne({ _id: id, role: 'employee' });
    if (!employee) {
      throw new ApiError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
    }

    const currentMonth = getCurrentMonth();
    const [openSession, monthSessions, totalSessions] = await Promise.all([
      AttendanceSession.findOne({ employee: employee._id, status: 'OPEN' }),
      AttendanceSession.find({
        employee: employee._id,
        workDate: { $regex: `^${currentMonth}-` },
      }).sort({ workDate: -1, checkInAt: -1 }),
      AttendanceSession.countDocuments({ employee: employee._id }),
    ]);

    const monthSeconds = monthSessions.reduce(
      (sum, s) => sum + (s.status === 'CLOSED' ? s.durationSeconds : 0),
      0
    );

    res.status(200).json({
      success: true,
      data: {
        employee: employee.toJSON(),
        attendanceSummary: {
          isCheckedIn: Boolean(openSession),
          activeSession: openSession ? openSession.toJSON() : null,
          currentMonth,
          currentMonthHours: secondsToHours(monthSeconds),
          currentMonthFormatted: formatDuration(monthSeconds),
          currentMonthSessions: monthSessions.length,
          totalSessionsAllTime: totalSessions,
        },
        recentSessions: monthSessions.slice(0, 10).map((s) => s.toJSON()),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, 'Invalid employee ID.', 'INVALID_ID');
    }

    const employee = await User.findOne({ _id: id, role: 'employee' });
    if (!employee) {
      throw new ApiError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
    }

    const updates = req.body as Partial<{
      employeeId: string;
      fullName: string;
      email: string;
      phone: string;
      department: string;
      designation: string;
    }>;

    if (updates.email && updates.email.toLowerCase() !== employee.email) {
      const emailTaken = await User.exists({
        email: updates.email.toLowerCase(),
        _id: { $ne: employee._id },
      });
      if (emailTaken) {
        throw new ApiError(409, 'Another account already uses this email address.', 'EMAIL_EXISTS');
      }
      employee.email = updates.email.toLowerCase();
    }

    if (updates.employeeId && updates.employeeId.toUpperCase() !== employee.employeeId) {
      const idTaken = await User.exists({
        employeeId: updates.employeeId.toUpperCase(),
        _id: { $ne: employee._id },
      });
      if (idTaken) {
        throw new ApiError(409, `Employee ID "${updates.employeeId}" is already in use.`, 'EMPLOYEE_ID_EXISTS');
      }
      employee.employeeId = updates.employeeId.toUpperCase();
    }

    if (updates.fullName !== undefined) employee.fullName = updates.fullName.trim();
    if (updates.phone !== undefined) employee.phone = updates.phone.trim();
    if (updates.department !== undefined) employee.department = updates.department.trim();
    if (updates.designation !== undefined) employee.designation = updates.designation.trim();

    await employee.save();

    res.status(200).json({
      success: true,
      message: 'Employee record updated successfully.',
      data: {
        employee: employee.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deactivateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, 'Invalid employee ID.', 'INVALID_ID');
    }

    const employee = await User.findOne({ _id: id, role: 'employee' });
    if (!employee) {
      throw new ApiError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
    }

    if (!employee.isActive) {
      throw new ApiError(400, 'Employee account is already deactivated.', 'ALREADY_INACTIVE');
    }

    const now = new Date();
    employee.isActive = false;
    employee.deactivatedAt = now;
    employee.tokenVersion += 1;
    await employee.save();

    // Cleanly close any open attendance session if the employee was checked in
    const openSession = await AttendanceSession.findOne({
      employee: employee._id,
      status: 'OPEN',
    });
    if (openSession) {
      openSession.checkOutAt = now;
      openSession.durationSeconds = calculateDurationSeconds(openSession.checkInAt, now);
      openSession.status = 'CLOSED';
      await openSession.save();
    }

    res.status(200).json({
      success: true,
      message: 'Employee account deactivated successfully.',
      data: {
        employee: employee.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function activateEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, 'Invalid employee ID.', 'INVALID_ID');
    }

    const employee = await User.findOne({ _id: id, role: 'employee' });
    if (!employee) {
      throw new ApiError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
    }

    if (employee.isActive) {
      throw new ApiError(400, 'Employee account is already active.', 'ALREADY_ACTIVE');
    }

    employee.isActive = true;
    employee.deactivatedAt = null;
    await employee.save();

    res.status(200).json({
      success: true,
      message: 'Employee account reactivated successfully.',
      data: {
        employee: employee.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function resetEmployeePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, 'Invalid employee ID.', 'INVALID_ID');
    }

    const employee = await User.findOne({ _id: id, role: 'employee' });
    if (!employee) {
      throw new ApiError(404, 'Employee record not found.', 'EMPLOYEE_NOT_FOUND');
    }

    const temporaryPassword = generateTemporaryPassword(12);
    employee.passwordHash = await hashPassword(temporaryPassword);
    employee.mustChangePassword = true;
    employee.tokenVersion += 1;
    await employee.save();

    res.status(200).json({
      success: true,
      message: 'Temporary password regenerated. Employee will be required to change it on next login.',
      data: {
        employee: employee.toJSON(),
        temporaryPassword,
      },
    });
  } catch (err) {
    next(err);
  }
}
