import { env } from '../config/env';
import { User } from '../models/User';
import { hashPassword } from '../utils/password';

export async function seedInitialData(): Promise<void> {
  // Ensure default Admin exists (employees are created by the Admin via the UI)
  const existingAdmin = await User.findOne({ email: env.seedAdminEmail });
  if (!existingAdmin) {
    await User.create({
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
}
