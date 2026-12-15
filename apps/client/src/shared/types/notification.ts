export type ProjectUnreadMessages = {
  project_id: string;
  project_title: string;
  unread_count: number;
};

export type NotificationsSummary = {
  pendingApplicationsCount: number;
  pendingInvitesCount: number;
  unreadMessagesCount: number;
  unreadMessagesByProject: ProjectUnreadMessages[];
};
// Журнал Telegram-уведомлений (страница куратора).
export type DeliveryStatus = "pending" | "sent" | "failed" | "skipped";

export type NotificationLogItem = {
  id: string;
  user_id: string;
  user_full_name: string;
  user_email: string;
  type: string;
  text: string;
  status: DeliveryStatus;
  attempts: number;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
};

export const deliveryStatusLabels: Record<DeliveryStatus, string> = {
  pending: "В очереди",
  sent: "Доставлено",
  failed: "Ошибка",
  skipped: "Пропущено",
};

export const notificationTypeLabels: Record<string, string> = {
  invite: "Приглашение",
  invite_accepted: "Приглашение принято",
  invite_rejected: "Приглашение отклонено",
  invite_reminder: "Напоминание о приглашении",
  deadline: "Дедлайн проекта",
};
