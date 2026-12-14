import type { InlineKeyboard } from "./telegram.api.js";

// Чистые функции бота: разбор команд и кнопок, экранирование текста. Покрыты тестами.

// "/start abc123" -> { command: "start", arg: "abc123" }
// "/projects@EduMatchTeamBot" -> { command: "projects", arg: "" } (так команды приходят в группах)
export function parseCommand(text: string | undefined): { command: string; arg: string } | null {
  if (!text || !text.startsWith("/")) return null;

  const [head = "", ...rest] = text.trim().split(/\s+/);
  const command = head.slice(1).split("@")[0]!.toLowerCase();

  return command ? { command, arg: rest.join(" ") } : null;
}

// Кнопки приглашения кодируются в callback_data как "inv:accept:<id>" / "inv:reject:<id>".
// Telegram ограничивает callback_data 64 байтами — uuid (36) влезает.
export function inviteCallbackData(action: "accept" | "reject", inviteId: string): string {
  return `inv:${action}:${inviteId}`;
}

export function parseInviteCallback(
  data: string | undefined
): { action: "accept" | "reject"; inviteId: string } | null {
  const match = /^inv:(accept|reject):([0-9a-f-]{36})$/.exec(data ?? "");

  if (!match) return null;

  return { action: match[1] as "accept" | "reject", inviteId: match[2]! };
}

export function inviteKeyboard(inviteId: string, siteUrl: string): InlineKeyboard {
  return {
    inline_keyboard: [
      [
        { text: "✅ Принять", callback_data: inviteCallbackData("accept", inviteId) },
        { text: "❌ Отклонить", callback_data: inviteCallbackData("reject", inviteId) },
      ],
      [{ text: "Открыть на сайте", url: siteUrl }],
    ],
  };
}

// Сообщения отправляются с parse_mode=HTML, поэтому имена и названия нужно экранировать,
// иначе символ "<" в названии проекта сломает сообщение.
export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
