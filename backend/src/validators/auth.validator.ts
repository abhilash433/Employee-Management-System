import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters long.')
      .max(128, 'New password must not exceed 128 characters.')
      .regex(/[A-Z]/, 'New password must include at least one uppercase letter.')
      .regex(/[a-z]/, 'New password must include at least one lowercase letter.')
      .regex(/[0-9]/, 'New password must include at least one number.'),
    confirmPassword: z.string().optional(),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.newPassword === data.confirmPassword,
    {
      message: 'Confirm password does not match new password.',
      path: ['confirmPassword'],
    }
  );
