// Уровень навыка хранится в двух колонках:
//   level_num 1–5 — используется в подборе команды (teamBuilder);
//   level (текст) — старое поле, оставлено, чтобы не ломать существующий код.
// Пишем всегда оба, текст вычисляем из числа.

export type SkillLevelText = "beginner" | "intermediate" | "advanced";

// Тип доказательства, которое пользователь может указать сам.
// 'peer_review' сюда не входит: его ставит система после оценки команды.
export const USER_EVIDENCE_TYPES = ["none", "github", "portfolio", "certificate"] as const;

export function levelNumToText(levelNum: number): SkillLevelText {
  if (levelNum <= 2) return "beginner";
  if (levelNum === 3) return "intermediate";
  return "advanced";
}

// Сохраняется ли подтверждение навыка после редактирования профиля.
// Подтверждение (verified) нельзя поставить себе самому — его даёт peer review.
// Если пользователь повысил уровень, подтверждение старого уровня
// к новому не относится, и оно снимается. Понизить уровень можно без потери.
export function keepsVerification(
  previous: { level_num: number; verified: boolean } | undefined,
  newLevelNum: number
): boolean {
  if (!previous || !previous.verified) return false;

  return newLevelNum <= previous.level_num;
}
