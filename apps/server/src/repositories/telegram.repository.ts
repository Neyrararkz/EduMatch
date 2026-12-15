import { db } from "../config/database.js";
import type { InlineKeyboard } from "../telegram/telegram.api.js";

export type TelegramUser = {
  id: string;
  full_name: string;
  telegram_chat_id: string | null; // BIGINT pg отдаёт строкой
  telegram_notifications: boolean;
};

const telegramUserFields = `id, full_name, telegram_chat_id, telegram_notifications`;

export async function findTelegramUserById(userId: string): Promise<TelegramUser | null> {
  const result = await db.query<TelegramUser>(
    `SELECT ${telegramUserFields} FROM users WHERE id = $1`,
    [userId]
  );

  return result.rows[0] ?? null;
}

export async function findUserByChatId(chatId: string): Promise<TelegramUser | null> {
  const result = await db.query<TelegramUser>(
    `SELECT ${telegramUserFields} FROM users WHERE telegram_chat_id = $1`,
    [chatId]
  );

  return result.rows[0] ?? null;
}

// Один чат — один аккаунт: если этот чат был привязан к другому аккаунту, отвязываем его.
export async function linkTelegramChat(userId: string, chatId: string): Promise<void> {
  const client = await db.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE users SET telegram_chat_id = NULL WHERE telegram_chat_id = $1 AND id <> $2`,
      [chatId, userId]
    );
    await client.query(
      `UPDATE users SET telegram_chat_id = $2, telegram_notifications = TRUE WHERE id = $1`,
      [userId, chatId]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function unlinkTelegramChat(userId: string): Promise<void> {
  await db.query(`UPDATE users SET telegram_chat_id = NULL WHERE id = $1`, [userId]);
}

export async function setTelegramNotifications(userId: string, enabled: boolean): Promise<void> {
  await db.query(`UPDATE users SET telegram_notifications = $2 WHERE id = $1`, [userId, enabled]);
}

// --- Журнал уведомлений ---

export type NotificationStatus = "pending" | "sent" | "failed" | "skipped";

export async function createNotificationLog(input: {
  userId: string;
  type: string;
  text: string;
  replyMarkup?: InlineKeyboard | undefined;
}): Promise<string> {
  const result = await db.query<{ id: string }>(
    `
    INSERT INTO notifications (user_id, type, text, reply_markup)
    VALUES ($1, $2, $3, $4)
    RETURNING id
    `,
    [input.userId, input.type, input.text, input.replyMarkup ? JSON.stringify(input.replyMarkup) : null]
  );

  return result.rows[0]!.id;
}

// Записывает итог попытки отправки: статус, +1 попытка, текст ошибки.
export async function updateNotificationLog(
  id: string,
  status: Exclude<NotificationStatus, "pending">,
  error: string | null
): Promise<void> {
  // skipped — отправки не было, поэтому попытка не считается.
  const attemptIncrement = status === "skipped" ? 0 : 1;

  await db.query(
    `
    UPDATE notifications
    SET status = $2,
        attempts = attempts + $3,
        last_error = $4,
        sent_at = CASE WHEN $5 THEN NOW() ELSE sent_at END
    WHERE id = $1
    `,
    [id, status, attemptIncrement, error, status === "sent"]
  );
}

// Всё, что нужно для отправки: само уведомление + чат и флаг /on /off получателя.
export type NotificationForDelivery = {
  id: string;
  text: string;
  reply_markup: InlineKeyboard | null; // JSONB pg отдаёт уже объектом
  telegram_chat_id: string | null;
  telegram_notifications: boolean;
};

export async function findNotificationForDelivery(id: string): Promise<NotificationForDelivery | null> {
  const result = await db.query<NotificationForDelivery>(
    `
    SELECT n.id, n.text, n.reply_markup, u.telegram_chat_id, u.telegram_notifications
    FROM notifications n
    JOIN users u ON u.id = n.user_id
    WHERE n.id = $1
    `,
    [id]
  );

  return result.rows[0] ?? null;
}

export type NotificationLogItem = {
  id: string;
  user_id: string;
  user_full_name: string;
  user_email: string;
  type: string;
  text: string;
  status: NotificationStatus;
  attempts: number;
  last_error: string | null;
  created_at: Date;
  sent_at: Date | null;
};

export type NotificationLogFilters = {
  status?: NotificationStatus | undefined;
  type?: string | undefined;
  search?: string | undefined;
};

// Журнал для куратора: последние 100 записей с фильтрами.
// Условия собираются из массива, значения идут параметрами ($1, $2...), а не в текст SQL.
export async function findNotificationLog(filters: NotificationLogFilters): Promise<NotificationLogItem[]> {
  const conditions: string[] = [];
  const values: string[] = [];

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`n.status = $${values.length}`);
  }

  if (filters.type) {
    values.push(filters.type);
    conditions.push(`n.type = $${values.length}`);
  }

  if (filters.search) {
    values.push(`%${filters.search}%`);
    conditions.push(`(u.full_name ILIKE $${values.length} OR u.email ILIKE $${values.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await db.query<NotificationLogItem>(
    `
    SELECT n.id, n.user_id, u.full_name AS user_full_name, u.email AS user_email,
           n.type, n.text, n.status, n.attempts, n.last_error, n.created_at, n.sent_at
    FROM notifications n
    JOIN users u ON u.id = n.user_id
    ${where}
    ORDER BY n.created_at DESC
    LIMIT 100
    `,
    values
  );

  return result.rows;
}

// Неудачные отправки, у которых ещё остались попытки (для автоповтора по cron).
export async function findFailedForRetry(maxAttempts: number): Promise<string[]> {
  const result = await db.query<{ id: string }>(
    `
    SELECT id FROM notifications
    WHERE status = 'failed' AND attempts < $1
    ORDER BY created_at
    LIMIT 50
    `,
    [maxAttempts]
  );

  return result.rows.map((row) => row.id);
}
