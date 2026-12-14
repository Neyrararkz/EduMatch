import { z } from "zod";

import { USER_EVIDENCE_TYPES } from "../utils/skillLevels.js";

const userSkillSchema = z
  .object({
    skillId: z.string().uuid("Invalid skill id"),
    level: z.coerce.number().int().min(1, "Level must be 1–5").max(5, "Level must be 1–5"),
    evidenceType: z.enum(USER_EVIDENCE_TYPES).default("none"),
    evidenceUrl: z.string().url("Invalid evidence url").max(500).optional(),
  })
  .refine((skill) => skill.evidenceType === "none" || Boolean(skill.evidenceUrl), {
    message: "Evidence url is required for this evidence type",
    path: ["evidenceUrl"],
  });

export const updateUserSkillsSchema = z.object({
  body: z.object({
    skills: z.array(userSkillSchema).max(30, "Maximum 30 skills allowed"),
  }),
});

export type UpdateUserSkillsBody = z.infer<
  typeof updateUserSkillsSchema
>["body"];
