import { NextFunction, Request, Response } from 'express';
import { User } from '../models/User';
import { ApiError } from '../middleware/errorHandler';
import { hashPassword, verifyPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as { email: string; password: string };

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new ApiError(
        403,
        'Your account has been deactivated. Please contact your administrator.',
        'ACCOUNT_DEACTIVATED'
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAccessToken({
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    res.status(200).json({
      success: true,
      data: {
        token,
        user: user.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    res.status(200).json({
      success: true,
      data: {
        user: req.user.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      throw new ApiError(404, 'User account not found.', 'USER_NOT_FOUND');
    }

    const matchesCurrent = await verifyPassword(currentPassword, user.passwordHash);
    if (!matchesCurrent) {
      throw new ApiError(400, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
    }

    user.passwordHash = await hashPassword(newPassword);
    user.mustChangePassword = false;
    user.passwordChangedAt = new Date();
    user.tokenVersion += 1;
    await user.save();

    const token = signAccessToken({
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
      data: {
        token,
        user: user.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    }

    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
}
