import { apiRequest } from "./client";
import type {
  DeliveryStatus,
  NotificationLogItem,
  NotificationsSummary,
} from "../types/notification";

export function getNotificationsSummary(token: string) {
  return apiRequest<{ summary: NotificationsSummary }>("/notifications/summary", {
    token,
  });
}

export function markProjectChatAsRead(projectId: string, token: string) {
  return apiRequest<{ message: string }>(`/notifications/projects/${projectId}/read`, {
    method: "POST",
    token,
  });
}

export function requestNotificationsRefresh() {
  window.dispatchEvent(new Event("edumatch-notifications-refresh"));
}
export type NotificationLogFilters = {
  status: string;
  type: string;
  search: string;
};

export function getNotificationLog(filters: NotificationLogFilters, token: string) {
  const params = new URLSearchParams(filters);

  return apiRequest<{ items: NotificationLogItem[] }>(`/notifications/log?${params}`, { token });
}

export function retryNotification(id: string, token: string) {
  return apiRequest<{ status: DeliveryStatus }>(`/notifications/log/${id}/retry`, {
    method: "POST",
    token,
  });
}
