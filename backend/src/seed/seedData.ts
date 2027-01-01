import { env } from '../config/env';
import { User } from '../models/User';
import { AttendanceSession } from '../models/AttendanceSession';
import { hashPassword } from '../utils/password';
import { calculateDurationSeconds, formatWorkDate } from '../utils/date';

function dateOffset(daysAgo: number, hours: number, minutes: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export async function seedInitialData(): Promise<void> {
  // 1. Ensure default Admin exists
  let admin = await User.findOne({ email: env.seedAdminEmail });
  if (!admin) {
    admin = await User.create({
      employeeId: 'ADM-001',
      fullName: env.seedAdminName,
      email: env.seedAdminEmail,
      phone: '+94 11 234 5678',
      department: 'Administration',
      designation: 'HR & Operations Admin',
      role: 'admin',
      passwordHash: await hashPassword(env.seedAdminPassword),
      mustChangePassword: false,
      isActive: true,
    });
  }

  // 2. Seed sample employees if none exist yet
  const existingEmployees = await User.countDocuments({ role: 'employee' });
  if (existingEmployees > 0) {
    return;
  }

  const sampleEmployees = [
    {
      employeeId: 'EMP-001',
      fullName: 'Nimali Perera',
      email: 'nimali.perera@lesstaxi.com',
      phone: '+94 77 451 2201',
      department: 'Engineering',
      designation: 'Software Engineer',
      password: 'Employee@123',
      mustChangePassword: false,
      isActive: true,
    },
    {
      employeeId: 'EMP-002',
      fullName: 'Kasun Silva',
      email: 'kasun.silva@lesstaxi.com',
      phone: '+94 71 889 3412',
      department: 'Operations',
      designation: 'Fleet Coordinator',
      password: 'TempPass@123',
      mustChangePassword: true, // Demonstrates forced first-login password change
      isActive: true,
    },
    {
      employeeId: 'EMP-003',
      fullName: 'Dilani Fernando',
      email: 'dilani.fernando@lesstaxi.com',
      phone: '+94 76 312 9087',
      department: 'Customer Support',
      designation: 'Support Specialist',
      password: 'Employee@123',
      mustChangePassword: false,
      isActive: true,
    },
    {
      employeeId: 'EMP-004',
      fullName: 'Tharindu Jayawardena',
      email: 'tharindu.j@lesstaxi.com',
      phone: '+94 70 554 7711',
      department: 'Finance',
      designation: 'Accounts Executive',
      password: 'Employee@123',
      mustChangePassword: false,
      isActive: false, // Demonstrates deactivated employee record
    },
  ];

  const createdUsers = [];
  for (const emp of sampleEmployees) {
    const user = await User.create({
      employeeId: emp.employeeId,
      fullName: emp.fullName,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      designation: emp.designation,
      role: 'employee',
      passwordHash: await hashPassword(emp.password),
      mustChangePassword: emp.mustChangePassword,
      isActive: emp.isActive,
      deactivatedAt: emp.isActive ? null : new Date(),
      createdBy: admin._id,
    });
    createdUsers.push(user);
  }

  // 3. Seed realistic multi-session attendance history for Nimali (EMP-001) & Dilani (EMP-003)
  const nimali = createdUsers[0];
  const dilani = createdUsers[2];

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 5, 0, 0);

  const twoHoursAgo = new Date(Math.max(startOfToday.getTime(), now.getTime() - 2 * 60 * 60 * 1000));
  const oneHourAgo = new Date(Math.max(twoHoursAgo.getTime() + 15 * 60 * 1000, now.getTime() - 60 * 60 * 1000));
  const fortyFiveMinsAgo = new Date(Math.max(startOfToday.getTime(), now.getTime() - 45 * 60 * 1000));

  const sampleSessions = [
    // Nimali — 2 days ago (2 sessions: morning + afternoon)
    { employee: nimali._id, in: dateOffset(2, 8, 30), out: dateOffset(2, 12, 45) },
    { employee: nimali._id, in: dateOffset(2, 13, 30), out: dateOffset(2, 17, 45) },
    // Nimali — yesterday (2 sessions: morning + evening)
    { employee: nimali._id, in: dateOffset(1, 9, 0), out: dateOffset(1, 13, 15) },
    { employee: nimali._id, in: dateOffset(1, 14, 0), out: dateOffset(1, 18, 30) },
    // Nimali — today (completed session earlier today so she can immediately test checking in again)
    { employee: nimali._id, in: twoHoursAgo, out: oneHourAgo },
    // Dilani — yesterday (single full shift)
    { employee: dilani._id, in: dateOffset(1, 8, 0), out: dateOffset(1, 16, 30) },
    // Dilani — today (currently checked in!)
    { employee: dilani._id, in: fortyFiveMinsAgo, out: null },
  ];

  for (const s of sampleSessions) {
    const isClosed = s.out !== null;
    await AttendanceSession.create({
      employee: s.employee,
      workDate: formatWorkDate(s.in),
      checkInAt: s.in,
      checkOutAt: s.out,
      durationSeconds: isClosed && s.out ? calculateDurationSeconds(s.in, s.out) : 0,
      status: isClosed ? 'CLOSED' : 'OPEN',
    });
  }
}
