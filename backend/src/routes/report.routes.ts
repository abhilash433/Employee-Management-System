import { Router } from 'express';
import { getAdminDashboard, getMonthlyAttendanceReport } from '../controllers/report.controller';
import { authenticate, authorize, requirePasswordChanged } from '../middleware/auth';
import { validateQuery } from '../middleware/validate';
import { attendanceReportQuerySchema } from '../validators/attendance.validator';

const router = Router();

router.use(authenticate, requirePasswordChanged, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/attendance', validateQuery(attendanceReportQuerySchema), getMonthlyAttendanceReport);

export default router;
