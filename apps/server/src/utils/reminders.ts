import { escapeHtml } from "../telegram/telegram.parse.js";

// За сколько дней до дедлайна напоминать и через сколько часов напоминать о приглашении.
export const DEADLINE_REMIND_DAYS = 3;
export const INVITE_REMIND_AFTER_HOURS = 24;
// Сколько раз автоматически пробовать отправить неудачное уведомление.
export const MAX_DELIVERY_ATTEMPTS = 3;

// 1 день, 2 дня, 5 дней, 11 дней, 21 день, 22 дня
export function pluralDays(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;

  if (mod10 === 1 && mod100 !== 11) return `${n} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} дня`;
  return `${n} дней`;
}

export function deadlineReminderText(projectTitle: string, daysLeft: number): string {
  const when = daysLeft <= 0 ? "сегодня" : `через ${pluralDays(daysLeft)}`;

  return `⏰ Дедлайн проекта <b>${escapeHtml(projectTitle)}</b> ${when}.`;
}

// Автоповтор: только неудачные отправки и только пока не исчерпаны попытки.
export function shouldAutoRetry(log: { status: string; attempts: number }): boolean {
  return log.status === "failed" && log.attempts < MAX_DELIVERY_ATTEMPTS;
}
