import express from "express";

import {
  createTelegramLinkController,
  deleteTelegramLinkController,
  telegramWebhookController,
} from "../controllers/telegram.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

export const telegramRouter: express.Router = express.Router();

// Webhook без JWT: его вызывает Telegram, защита — секрет в заголовке.
telegramRouter.post("/webhook", telegramWebhookController);

// Привязка/отвязка — для вошедшего пользователя.
telegramRouter.post("/link", authMiddleware, createTelegramLinkController);
telegramRouter.delete("/link", authMiddleware, deleteTelegramLinkController);
