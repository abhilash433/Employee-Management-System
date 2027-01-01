import { NextFunction, Request, Response } from 'express';
import { IUser, User, UserRole } from '../models/User';
import { verifyAccessToken } from '../utils/jwt';
import { ApiError } from './errorHandler';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

/**
 * Verifies the Bearer JWT, loads the user from MongoDB, and verifies:
 * 1. Account exists
 * 2. Account is active (not deactivated)
 * 3. Token version matches (invalidates tokens after logout-all, password reset, or deactivation)
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Please log in.', 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is missing.', 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new ApiError(401, 'Your session has expired or is invalid. Please log in again.', 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'Account no longer exists.', 'UNAUTHORIZED');
    }

    if (!user.isActive) {
      throw new ApiError(
        403,
        'Your account has been deactivated. Please contact your administrator.',
        'ACCOUNT_DEACTIVATED'
      );
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw new ApiError(401, 'Session is no longer valid. Please log in again.', 'SESSION_REVOKED');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Blocks access to protected application routes until an employee changes
 * their administrator-generated temporary password.
 */
export function requirePasswordChanged(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new ApiError(401, 'Authentication required.', 'UNAUTHORIZED'));
    return;
  }

  if (req.user.mustChangePassword) {
    next(
      new ApiError(
        403,
        'You must change your temporary password before accessing this resource.',
        'PASSWORD_CHANGE_REQUIRED'
      )
    );
    return;
  }

  next();
}

/**
 * Restricts route access to users with one of the specified roles.
 */
export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required.', 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ApiError(
          403,
          'You do not have permission to perform this action.',
          'FORBIDDEN'
        )
      );
      return;
    }

    next();
  };
}
