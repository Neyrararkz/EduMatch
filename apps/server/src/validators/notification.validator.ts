import { z } from "zod";

// Фильтры журнала уведомлений. Пустая строка из формы = фильтра нет.
export const notificationLogQuerySchema = z.object({
  query: z.object({
    status: z.enum(["pending", "sent", "failed", "skipped"]).or(z.literal("")).optional(),
    type: z.string().max(40).optional(),
    search: z.string().trim().max(100).optional(),
  }),
});

export const notificationIdParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid notification id"),
  }),
});
