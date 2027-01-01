import { Router } from 'express';
import {
  checkIn,
  checkOut,
  getAttendanceHistory,
  getTodayAttendance,
} from '../controllers/attendance.controller';
import { authenticate, authorize, requirePasswordChanged } from '../middleware/auth';
import { validateQuery } from '../middleware/validate';
import { attendanceHistoryQuerySchema } from '../validators/attendance.validator';

const router = Router();

// Strictly employee-only & blocked until temporary password is changed
router.use(authenticate, requirePasswordChanged, authorize('employee'));

router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.get('/today', getTodayAttendance);
router.get('/history', validateQuery(attendanceHistoryQuerySchema), getAttendanceHistory);

export default router;
