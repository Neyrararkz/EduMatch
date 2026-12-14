import { type RequestHandler } from "express";

import { findPublicUserById } from "../repositories/users.repository.js";
import { AppError } from "../utils/app-error.js";
import { type UserRole } from "../utils/roles.js";

// Ставится после authMiddleware. Роль читаем из БД, а не из токена:
// если куратор поменял роль, она действует сразу, без перелогина.
export function requireRole(...roles: UserRole[]): RequestHandler {
  return async (req, _res, next) => {
    const userId = req.user?.userId;

    if (!userId) {
      return next(new AppError(401, "Unauthorized"));
    }

    try {
      const user = await findPublicUserById(userId);

      if (!user) {
        return next(new AppError(401, "User not found"));
      }

      if (!roles.includes(user.role)) {
        return next(new AppError(403, "Not enough permissions for this action"));
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
