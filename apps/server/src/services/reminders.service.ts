import { redisClient } from "../config/redis.js";
import { findInviteById } from "../repositories/invites.repository.js";
import { findStaleInviteIds, findUpcomingDeadlines } from "../repositories/reminders.repository.js";
import { findFailedForRetry } from "../repositories/telegram.repository.js";
import { inviteKeyboard } from "../telegram/telegram.parse.js";
import {
  DEADLINE_REMIND_DAYS,
  INVITE_REMIND_AFTER_HOURS,
  MAX_DELIVERY_ATTEMPTS,
  deadlineReminderText,
} from "../utils/reminders.js";
import {
  deliverNotification,
  inviteMessageText,
  notifyUser,
  siteUrl,
} from "./telegramNotify.service.js";

// Одно и то же напоминание отправляем не чаще раза в ~сутки.
// cron дёргает нас каждый час, поэтому без этой защиты люди получали бы его 24 раза.
const REMIND_ONCE_PER_SECONDS = 20 * 60 * 60;

// SET NX: ключ записывается, только если его ещё нет. true — напоминать можно.
async function claimReminder(key: string): Promise<boolean> {
  const result = await redisClient.set(key, "1", { NX: true, EX: REMIND_ONCE_PER_SECONDS });
  return result === "OK";
}

export type RemindersResult = {
  retried: number;
  deadlineReminders: number;
  inviteReminders: number;
};

// Вызывается внешним планировщиком через POST /api/cron/reminders.
export async function runReminders(): Promise<RemindersResult> {
  const result: RemindersResult = { retried: 0, deadlineReminders: 0, inviteReminders: 0 };

  // 1. Повтор неудачных отправок (до MAX_DELIVERY_ATTEMPTS попыток).
  //    Делаем первым, чтобы не повторять то, что упадёт в этом же запуске.
  for (const logId of await findFailedForRetry(MAX_DELIVERY_ATTEMPTS)) {
    await deliverNotification(logId);
    result.retried += 1;
  }

  // 2. Дедлайн проекта в ближайшие дни — всем участникам и автору.
  for (const item of await findUpcomingDeadlines(DEADLINE_REMIND_DAYS)) {
    if (!(await claimReminder(`reminder:deadline:${item.project_id}:${item.user_id}`))) continue;

    await notifyUser(item.user_id, "deadline", deadlineReminderText(item.project_title, item.days_left));
    result.deadlineReminders += 1;
  }

  // 3. Приглашения без ответа — повторяем сообщение с кнопками.
  for (const inviteId of await findStaleInviteIds(INVITE_REMIND_AFTER_HOURS)) {
    if (!(await claimReminder(`reminder:invite:${inviteId}`))) continue;

    const invite = await findInviteById(inviteId);
    if (!invite) continue;

    await notifyUser(
      invite.user_id,
      "invite_reminder",
      `⏳ Вы ещё не ответили на приглашение\n\n${inviteMessageText(invite)}`,
      inviteKeyboard(invite.id, siteUrl("/applications"))
    );
    result.inviteReminders += 1;
  }

  return result;
}
