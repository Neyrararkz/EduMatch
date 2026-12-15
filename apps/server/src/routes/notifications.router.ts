import express from "express";

import {
  getNotificationsSummaryController,
  markProjectMessagesAsReadController,
} from "../controllers/notifications.controller.js";
import {
  getNotificationLogController,
  retryNotificationController,
} from "../controllers/notificationLog.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  notificationIdParamsSchema,
  notificationLogQuerySchema,
} from "../validators/notification.validator.js";
import { projectIdParamsSchema } from "../validators/project.validator.js";

export const notificationsRouter: express.Router = express.Router();

notificationsRouter.use(authMiddleware);

notificationsRouter.get("/summary", getNotificationsSummaryController);

notificationsRouter.post(
  "/projects/:id/read",
  validate(projectIdParamsSchema),
  markProjectMessagesAsReadController
);

// Журнал Telegram-уведомлений и повторная отправка — только для куратора.
notificationsRouter.get(
  "/log",
  requireRole("curator"),
  validate(notificationLogQuerySchema),
  getNotificationLogController
);

notificationsRouter.post(
  "/log/:id/retry",
  requireRole("curator"),
  validate(notificationIdParamsSchema),
  retryNotificationController
);