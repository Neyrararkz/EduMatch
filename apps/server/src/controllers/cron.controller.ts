import { type RequestHandler } from "express";

import { env } from "../config/env.js";
import { runReminders } from "../services/reminders.service.js";
import { isValidSecret } from "../utils/request.js";

// Вызывает внешний планировщик (cron-job.org) раз в час.
// JWT тут нет: доступ только по секрету в заголовке x-cron-secret.
export const runRemindersController: RequestHandler = async (req, res, next) => {
  if (!isValidSecret(req.header("x-cron-secret"), env.CRON_SECRET)) {
    res.sendStatus(401);
    return;
  }

  try {
    const result = await runReminders();

    res.json(result);
  } catch (error) {
    next(error);
  }
};
