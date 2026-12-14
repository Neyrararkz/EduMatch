export type Skill = {
  id: string;
  name: string;
  created_at: string;
};

export type EvidenceType = "none" | "github" | "portfolio" | "certificate";

export type UserSkill = {
  id: string;
  name: string;
  level: "beginner" | "intermediate" | "advanced";
  level_num: number;
  // 'peer_review' приходит с сервера, но выбрать его сам пользователь не может
  evidence_type: EvidenceType | "peer_review";
  evidence_url: string | null;
  verified: boolean;
};

export type UpdateUserSkillInput = {
  skillId: string;
  level: number;
  evidenceType: EvidenceType;
  evidenceUrl?: string;
};

export const skillLevelLabels: Record<number, string> = {
  1: "Новичок",
  2: "Базовый",
  3: "Средний",
  4: "Продвинутый",
  5: "Эксперт",
};

export const evidenceLabels: Record<EvidenceType, string> = {
  none: "Без подтверждения",
  github: "GitHub",
  portfolio: "Портфолио",
  certificate: "Сертификат",
};

// Переводит навык из ответа сервера в формат запроса на сохранение.
// Тип доказательства без ссылки не отправляем (сервер его не примет).
export function toSkillInput(skill: UserSkill): UpdateUserSkillInput {
  const evidenceType =
    skill.evidence_type === "peer_review" || !skill.evidence_url
      ? "none"
      : skill.evidence_type;

  return {
    skillId: skill.id,
    level: skill.level_num,
    evidenceType,
    evidenceUrl: evidenceType === "none" ? undefined : skill.evidence_url ?? undefined,
  };
}
