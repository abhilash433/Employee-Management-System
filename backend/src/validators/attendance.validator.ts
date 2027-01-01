import { z } from 'zod';

const monthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const attendanceHistoryQuerySchema = z.object({
  month: z
    .string()
    .regex(monthRegex, 'Month must be in YYYY-MM format.')
    .optional(),
});

export const attendanceReportQuerySchema = z.object({
  employeeId: z.string().trim().min(1, 'Employee selection is required.'),
  month: z.string().regex(monthRegex, 'Month must be in YYYY-MM format (e.g. 2027-01).'),
});
