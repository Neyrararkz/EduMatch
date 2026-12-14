import { type RequestHandler } from "express";

import { env } from "../config/env.js";
import {
  createTelegramLink,
  handleTelegramUpdate,
  unlinkTelegram,
} from "../services/telegramBot.service.js";
import { getAuthUserId } from "../utils/request.js";

// Telegram присылает сюда каждое сообщение и нажатие кнопки.
// Проверяем секрет из заголовка: без него любой мог бы слать нам поддельные обновления.
export const telegramWebhookController: RequestHandler = (req, res) => {
  const secret = req.header("x-telegram-bot-api-secret-token");

  if (!env.TELEGRAM_WEBHOOK_SECRET || secret !== env.TELEGRAM_WEBHOOK_SECRET) {
    res.sendStatus(401);
    return;
  }

  // Отвечаем 200 сразу: иначе при долгой обработке Telegram пришлёт то же обновление повторно.
  res.sendStatus(200);

  handleTelegramUpdate(req.body).catch((error: unknown) => {
    console.error("[telegram] update handling failed:", error);
  });
};

export const createTelegramLinkController: RequestHandler = async (req, res, next) => {
  try {
    const link = await createTelegramLink(getAuthUserId(req));

    res.status(200).json(link);
  } catch (error) {
    next(error);
  }
};

export const deleteTelegramLinkController: RequestHandler = async (req, res, next) => {
  try {
    await unlinkTelegram(getAuthUserId(req));

    res.status(200).json({ message: "Telegram unlinked" });
  } catch (error) {
    next(error);
  }
};
