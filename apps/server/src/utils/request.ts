import { timingSafeEqual } from "node:crypto";
import { type Request } from "express";

import { AppError } from "./app-error.js";

// Сверка секрета из заголовка (webhook Telegram, cron). timingSafeEqual сравнивает
// за одинаковое время, чтобы по скорости ответа нельзя было угадывать секрет по символу.
// Если секрет на сервере не задан, эндпоинт закрыт для всех.
export function isValidSecret(provided: string | undefined, expected: string): boolean {
  if (!expected || !provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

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
