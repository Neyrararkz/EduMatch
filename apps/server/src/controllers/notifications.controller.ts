import { type RequestHandler } from "express";

import {
  getNotificationsSummary,
  markProjectMessagesAsRead,
} from "../services/notifications.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";

export const getNotificationsSummaryController: RequestHandler = async (req, res, next) => {
  try {
    const summary = await getNotificationsSummary(getAuthUserId(req));

    res.json({ summary });
  } catch (error) {
    next(error);
  }
};

export const markProjectMessagesAsReadController: RequestHandler = async (req, res, next) => {
  try {
    await markProjectMessagesAsRead(getRequiredParam(req, "id"), getAuthUserId(req));

    res.json({ message: "Project messages marked as read" });
  } catch (error) {
    next(error);
  }
};
