import { type Request } from "express";

import { AppError } from "./app-error.js";

// Общие хелперы для контроллеров, чтобы не копировать одинаковые проверки.

export function getAuthUserId(req: Request): string {
  const userId = req.user?.userId;

  if (!userId) {
    throw new AppError(401, "Unauthorized");
  }

  return userId;
}

export function getRequiredParam(req: Request, name: string): string {
  const value = req.params[name];

  if (typeof value !== "string" || value.length === 0) {
    throw new AppError(400, `Parameter ${name} is required`);
  }

  return value;
}
