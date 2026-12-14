import { z } from "zod";

export const createInviteSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid project id"),
    roleId: z.string().uuid("Invalid role id"),
  }),
  body: z.object({
    userId: z.string().uuid("Invalid user id"),
  }),
});

export const respondInviteSchema = z.object({
  params: z.object({
    inviteId: z.string().uuid("Invalid invite id"),
  }),
  body: z.object({
    action: z.enum(["accept", "reject"]),
  }),
});

export const createReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid project id"),
  }),
  body: z.object({
    targetId: z.string().uuid("Invalid user id"),
    contribution: z.coerce.number().int().min(1).max(5),
    deadlines: z.coerce.number().int().min(1).max(5),
    communication: z.coerce.number().int().min(1).max(5),
    quality: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(1000).optional(),
  }),
});

export type CreateInviteBody = z.infer<typeof createInviteSchema>["body"];
export type RespondInviteBody = z.infer<typeof respondInviteSchema>["body"];
export type CreateReviewBody = z.infer<typeof createReviewSchema>["body"];
