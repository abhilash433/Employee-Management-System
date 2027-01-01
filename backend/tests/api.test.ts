import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app';
import { User } from '../src/models/User';
import { AttendanceSession } from '../src/models/AttendanceSession';
import { hashPassword } from '../src/utils/password';
import { getCurrentMonth } from '../src/utils/date';

let mongod: MongoMemoryServer;
const app = createApp();

let adminToken = '';
let employeeId = '';
let employeeTempPassword = '';
let employeeToken = '';

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await AttendanceSession.syncIndexes();

  await User.create({
    employeeId: 'ADM-001',
    fullName: 'Test Admin',
    email: 'admin@lesstaxi.com',
    phone: '+94 11 222 3333',
    department: 'Administration',
    designation: 'HR Admin',
    role: 'admin',
    passwordHash: await hashPassword('Admin@123'),
    mustChangePassword: false,
    isActive: true,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

describe('Mini HR & Attendance Management System API', () => {
  it('returns API health status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  describe('Authentication & Admin Employee Creation', () => {
    it('rejects invalid login credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@lesstaxi.com', password: 'WrongPassword1' });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('logs in admin and returns JWT', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@lesstaxi.com', password: 'Admin@123' });
      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.role).toBe('admin');
      expect(res.body.data.user.passwordHash).toBeUndefined();
      adminToken = res.body.data.token;
    });

    it('validates employee creation payload on the server', async () => {
      const res = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ fullName: 'A', email: 'not-an-email', phone: '12' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('allows admin to create an employee and generates a temporary password', async () => {
      const res = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fullName: 'Amal Perera',
          email: 'amal.perera@lesstaxi.com',
          phone: '+94 77 123 4567',
          department: 'Engineering',
          designation: 'Software Engineer Trainee',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.employee.employeeId).toBe('EMP-001');
      expect(res.body.data.employee.mustChangePassword).toBe(true);
      expect(res.body.data.temporaryPassword).toBeTruthy();
      expect(res.body.data.temporaryPassword.length).toBeGreaterThanOrEqual(8);

      employeeId = res.body.data.employee._id;
      employeeTempPassword = res.body.data.temporaryPassword;
    });

    it('rejects duplicate employee email', async () => {
      const res = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fullName: 'Another User',
          email: 'amal.perera@lesstaxi.com',
          phone: '+94 77 999 8888',
          department: 'Operations',
          designation: 'Coordinator',
        });
      expect(res.status).toBe(409);
    });
  });

  describe('Forced First-Login Password Change & Role Permissions', () => {
    it('logs in new employee with temporary password and flags mustChangePassword=true', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'amal.perera@lesstaxi.com', password: employeeTempPassword });

      expect(res.status).toBe(200);
      expect(res.body.data.user.mustChangePassword).toBe(true);
      employeeToken = res.body.data.token;
    });

    it('blocks attendance endpoints until temporary password is changed', async () => {
      const res = await request(app)
        .post('/api/attendance/check-in')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');
    });

    it('rejects weak new passwords on password change', async () => {
      const res = await request(app)
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ currentPassword: employeeTempPassword, newPassword: 'weak' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('changes temporary password, revokes old token, and issues a fresh token', async () => {
      const oldToken = employeeToken;
      const res = await request(app)
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${oldToken}`)
        .send({
          currentPassword: employeeTempPassword,
          newPassword: 'SecureNewPass@2027',
          confirmPassword: 'SecureNewPass@2027',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.user.mustChangePassword).toBe(false);
      expect(res.body.data.token).toBeTruthy();
      employeeToken = res.body.data.token;

      // Old token must be rejected
      const staleCheck = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${oldToken}`);
      expect(staleCheck.status).toBe(401);
    });

    it('blocks employee from accessing admin routes', async () => {
      const empListRes = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(empListRes.status).toBe(403);

      const reportRes = await request(app)
        .get(`/api/reports/attendance?employeeId=${employeeId}&month=${getCurrentMonth()}`)
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(reportRes.status).toBe(403);
    });

    it('blocks admin from accessing employee-only attendance routes', async () => {
      const res = await request(app)
        .post('/api/attendance/check-in')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('Attendance Check-In / Check-Out & Multiple Sessions', () => {
    it('prevents checking out without an active check-in', async () => {
      const res = await request(app)
        .post('/api/attendance/check-out')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('NOT_CHECKED_IN');
    });

    it('checks in (session 1) and prevents duplicate check-in while already checked in', async () => {
      const checkIn1 = await request(app)
        .post('/api/attendance/check-in')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(checkIn1.status).toBe(201);
      expect(checkIn1.body.data.session.status).toBe('OPEN');
      expect(checkIn1.body.data.session.checkInAt).toBeTruthy();

      const duplicateCheckIn = await request(app)
        .post('/api/attendance/check-in')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(duplicateCheckIn.status).toBe(409);
      expect(duplicateCheckIn.body.error.code).toBe('ALREADY_CHECKED_IN');
    });

    it('checks out (session 1) and supports a second session on the same day', async () => {
      const checkOut1 = await request(app)
        .post('/api/attendance/check-out')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(checkOut1.status).toBe(200);
      expect(checkOut1.body.data.session.status).toBe('CLOSED');
      expect(checkOut1.body.data.session.checkOutAt).toBeTruthy();

      const checkIn2 = await request(app)
        .post('/api/attendance/check-in')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(checkIn2.status).toBe(201);

      const checkOut2 = await request(app)
        .post('/api/attendance/check-out')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(checkOut2.status).toBe(200);

      const todayRes = await request(app)
        .get('/api/attendance/today')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(todayRes.status).toBe(200);
      expect(todayRes.body.data.sessions).toHaveLength(2);
      expect(todayRes.body.data.isCheckedIn).toBe(false);
    });

    it('returns grouped attendance history for the employee', async () => {
      const res = await request(app)
        .get(`/api/attendance/history?month=${getCurrentMonth()}`)
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.days).toHaveLength(1);
      expect(res.body.data.days[0].sessionCount).toBe(2);
    });
  });

  describe('Admin Employee Management & Monthly Attendance Report', () => {
    it('searches employees by name and edits employee record', async () => {
      const searchRes = await request(app)
        .get('/api/employees?search=Amal')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data.employees).toHaveLength(1);

      const editRes = await request(app)
        .put(`/api/employees/${employeeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ designation: 'Junior Software Engineer' });
      expect(editRes.status).toBe(200);
      expect(editRes.body.data.employee.designation).toBe('Junior Software Engineer');
    });

    it('generates monthly attendance report with daily sessions and monthly totals', async () => {
      const currentMonth = getCurrentMonth();
      const res = await request(app)
        .get(`/api/reports/attendance?employeeId=${employeeId}&month=${currentMonth}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.employee.fullName).toBe('Amal Perera');
      expect(res.body.data.summary.totalDaysWorked).toBe(1);
      expect(res.body.data.summary.totalSessions).toBe(2);
      expect(res.body.data.dailyRecords[0].sessions).toHaveLength(2);
    });

    it('deactivates employee, revokes active token, and blocks login', async () => {
      const deactivateRes = await request(app)
        .patch(`/api/employees/${employeeId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.data.employee.isActive).toBe(false);

      const existingTokenRes = await request(app)
        .get('/api/attendance/today')
        .set('Authorization', `Bearer ${employeeToken}`);
      expect(existingTokenRes.status).toBe(403);
      expect(existingTokenRes.body.error.code).toBe('ACCOUNT_DEACTIVATED');

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'amal.perera@lesstaxi.com', password: 'SecureNewPass@2027' });
      expect(loginRes.status).toBe(403);
      expect(loginRes.body.error.code).toBe('ACCOUNT_DEACTIVATED');
    });

    it('revokes token on logout', async () => {
      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(logoutRes.status).toBe(200);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(meRes.status).toBe(401);
    });
  });
});
