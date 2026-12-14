import { z } from "zod";

const requirementSchema = z.object({
  skillId: z.string().uuid("Invalid skill id"),
  minLevel: z.coerce.number().int().min(1).max(5),
  weight: z.coerce.number().int().min(1).max(3).default(1),
});

export const createProjectRoleSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid project id"),
  }),
  body: z.object({
    title: z.string().trim().min(2).max(80),
    hoursPerWeek: z.coerce.number().int().min(1).max(60),
    requirements: z
      .array(requirementSchema)
      .min(1, "Role needs at least one required skill")
      .max(10)
      .refine(
        (items) => new Set(items.map((item) => item.skillId)).size === items.length,
        "Skills in requirements must not repeat"
      ),
  }),
});

export const projectRoleParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid project id"),
    roleId: z.string().uuid("Invalid role id"),
  }),
});

export type CreateProjectRoleBody = z.infer<typeof createProjectRoleSchema>["body"];
