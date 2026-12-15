import { type RequestHandler } from "express";

import type { NotificationStatus } from "../repositories/telegram.repository.js";
import { getNotificationLog, retryNotification } from "../services/notificationLog.service.js";
import { getRequiredParam } from "../utils/request.js";

type LogQuery = { status?: NotificationStatus | ""; type?: string; search?: string };

export const getNotificationLogController: RequestHandler = async (req, res, next) => {
  try {
    // Query уже проверен Zod (notificationLogQuerySchema).
    const query = req.query as LogQuery;

    const items = await getNotificationLog({
      status: query.status || undefined,
      type: query.type || undefined,
      search: query.search || undefined,
    });

    res.json({ items });
  } catch (error) {
    next(error);
  }
};

export const retryNotificationController: RequestHandler = async (req, res, next) => {
  try {
    const status = await retryNotification(getRequiredParam(req, "id"));

    res.json({ status });
  } catch (error) {
    next(error);
  }
};
