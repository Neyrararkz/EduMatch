import { type RequestHandler } from "express";

import { getMessagesForProject } from "../services/chat.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";

export const getProjectMessagesController: RequestHandler = async (req, res, next) => {
  try {
    const messages = await getMessagesForProject(
      getRequiredParam(req, "id"),
      getAuthUserId(req)
    );

    res.status(200).json({ messages });
  } catch (error) {
    next(error);
  }
};
