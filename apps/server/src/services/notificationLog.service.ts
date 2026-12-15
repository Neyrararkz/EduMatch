import {
  findNotificationForDelivery,
  findNotificationLog,
  type NotificationLogFilters,
  type NotificationLogItem,
  type NotificationStatus,
} from "../repositories/telegram.repository.js";
import { AppError } from "../utils/app-error.js";
import { deliverNotification } from "./telegramNotify.service.js";

export function getNotificationLog(filters: NotificationLogFilters): Promise<NotificationLogItem[]> {
  return findNotificationLog(filters);
}

// Ручной повтор из журнала. Тот же текст и кнопки, что в первый раз; попытка +1.
export async function retryNotification(logId: string): Promise<NotificationStatus> {
  const item = await findNotificationForDelivery(logId);

  if (!item) {
    throw new AppError(404, "Уведомление не найдено");
  }

  return deliverNotification(logId);
}
