import { env } from "../config/env.js";

// Минимальная обёртка над Telegram Bot API: https://core.telegram.org/bots/api
// Каждый метод — это POST https://api.telegram.org/bot<токен>/<метод> с JSON.

export type InlineKeyboard = {
  inline_keyboard: { text: string; callback_data?: string; url?: string }[][];
};

export class TelegramApiError extends Error {}

export function isTelegramEnabled(): boolean {
  return env.TELEGRAM_BOT_TOKEN.length > 0;
}

export async function telegramRequest<T = unknown>(
  method: string,
  payload: Record<string, unknown>
): Promise<T> {
  if (!isTelegramEnabled()) {
    throw new TelegramApiError("Telegram bot is disabled (no TELEGRAM_BOT_TOKEN)");
  }

  const response = await fetch(
    `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  const data = (await response.json()) as { ok: boolean; result?: T; description?: string };

  if (!data.ok) {
    // В тексте ошибки нет токена: Telegram возвращает только описание.
    throw new TelegramApiError(data.description ?? `Telegram ${method} failed`);
  }

  return data.result as T;
}

export function sendMessage(chatId: string, text: string, replyMarkup?: InlineKeyboard) {
  return telegramRequest("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}

let cachedUsername: string | null = null;

// Юзернейм бота нужен для ссылки привязки t.me/<username>?start=<код>.
export async function getBotUsername(): Promise<string> {
  if (!cachedUsername) {
    const me = await telegramRequest<{ username: string }>("getMe", {});
    cachedUsername = me.username;
  }

  return cachedUsername;
}
