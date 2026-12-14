import { env } from "../config/env.js";
import type { InviteRecord } from "../repositories/invites.repository.js";
import {
  createNotificationLog,
  findTelegramUserById,
  updateNotificationLog,
  type NotificationStatus,
} from "../repositories/telegram.repository.js";
import { isTelegramEnabled, sendMessage, type InlineKeyboard } from "../telegram/telegram.api.js";
import { escapeHtml, inviteKeyboard } from "../telegram/telegram.parse.js";

export function siteUrl(path: string): string {
  return `${env.CLIENT_URL.replace(/\/$/, "")}${path}`;
}

// Единая точка отправки уведомлений. Каждое уведомление сначала пишется в журнал
// (таблица notifications), потом отправляется; итог (sent / failed / skipped) сохраняется.
// Функция никогда не бросает ошибку: сбой Telegram не должен ломать действие на сайте.
export async function notifyUser(
  userId: string,
  type: string,
  text: string,
  replyMarkup?: InlineKeyboard
): Promise<NotificationStatus> {
  try {
    const user = await findTelegramUserById(userId);

    if (!user) return "skipped";

    const logId = await createNotificationLog({ userId, type, text, replyMarkup });

    let skipReason: string | null = null;
    if (!isTelegramEnabled()) skipReason = "Бот выключен на сервере";
    else if (!user.telegram_chat_id) skipReason = "Telegram не подключён";
    else if (!user.telegram_notifications) skipReason = "Уведомления выключены (/off)";

    if (skipReason || !user.telegram_chat_id) {
      await updateNotificationLog(logId, "skipped", skipReason);
      return "skipped";
    }

    try {
      await sendMessage(user.telegram_chat_id, text, replyMarkup);
      await updateNotificationLog(logId, "sent", null);
      return "sent";
    } catch (error) {
      await updateNotificationLog(logId, "failed", (error as Error).message);
      return "failed";
    }
  } catch (error) {
    console.error("[telegram] notifyUser failed:", error);
    return "failed";
  }
}

export function inviteMessageText(invite: InviteRecord): string {
  return [
    "🤝 <b>Приглашение в команду</b>",
    `Проект: <b>${escapeHtml(invite.project_title)}</b>`,
    `Роль: <b>${escapeHtml(invite.role_title)}</b>`,
    `Пригласил(а): ${escapeHtml(invite.project_creator_name)}`,
  ].join("\n");
}

// Приглашённому — сообщение с кнопками «Принять» / «Отклонить».
export function notifyAboutInvite(invite: InviteRecord): Promise<NotificationStatus> {
  return notifyUser(
    invite.user_id,
    "invite",
    inviteMessageText(invite),
    inviteKeyboard(invite.id, siteUrl("/applications"))
  );
}

// Автору проекта — кто и как ответил на приглашение.
export function notifyAuthorAboutResponse(
  invite: InviteRecord,
  accepted: boolean
): Promise<NotificationStatus> {
  const text = accepted
    ? `✅ ${escapeHtml(invite.user_full_name)} принял(а) приглашение на роль <b>${escapeHtml(invite.role_title)}</b> в проекте «${escapeHtml(invite.project_title)}»`
    : `❌ ${escapeHtml(invite.user_full_name)} отклонил(а) приглашение на роль <b>${escapeHtml(invite.role_title)}</b> в проекте «${escapeHtml(invite.project_title)}»`;

  return notifyUser(invite.project_creator_id, accepted ? "invite_accepted" : "invite_rejected", text);
}
