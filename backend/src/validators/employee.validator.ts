import { z } from 'zod';

const phoneRegex = /^[+]?[0-9\s\-()]{7,20}$/;

export const createEmployeeSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,20}$/, 'Employee ID must be 3-20 characters (letters, numbers, hyphens, or underscores).')
    .optional()
    .or(z.literal('')),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name cannot exceed 100 characters.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, 'Please enter a valid phone number (7-20 digits).'),
  department: z
    .string()
    .trim()
    .min(2, 'Department is required.')
    .max(80, 'Department cannot exceed 80 characters.'),
  designation: z
    .string()
    .trim()
    .min(2, 'Designation is required.')
    .max(80, 'Designation cannot exceed 80 characters.'),
  temporaryPassword: z
    .string()
    .min(8, 'Temporary password must be at least 8 characters if provided manually.')
    .max(64)
    .optional()
    .or(z.literal('')),
});

export const updateEmployeeSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,20}$/, 'Employee ID must be 3-20 characters (letters, numbers, hyphens, or underscores).')
    .optional(),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name cannot exceed 100 characters.')
    .optional(),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .toLowerCase()
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, 'Please enter a valid phone number (7-20 digits).')
    .optional(),
  department: z
    .string()
    .trim()
    .min(2, 'Department must be at least 2 characters.')
    .max(80)
    .optional(),
  designation: z
    .string()
    .trim()
    .min(2, 'Designation must be at least 2 characters.')
    .max(80)
    .optional(),
});

export const listEmployeesQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(['all', 'active', 'inactive']).optional().default('all'),
  department: z.string().trim().optional(),
});
