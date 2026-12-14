// Правила приглашений и peer review — чистые функции без БД, поэтому покрыты тестами.

export type ReviewCheckInput = {
  projectStatus: string;
  authorId: string;
  targetId: string;
  memberIds: string[];
};

// Peer review: только в завершённом проекте, только внутри своей команды, не себе.
export function getReviewError(input: ReviewCheckInput): string | null {
  if (input.projectStatus !== "completed") {
    return "Оценивать команду можно только после завершения проекта";
  }

  if (!input.memberIds.includes(input.authorId)) {
    return "Оценивать могут только участники проекта";
  }

  if (input.authorId === input.targetId) {
    return "Нельзя оценить самого себя";
  }

  if (!input.memberIds.includes(input.targetId)) {
    return "Этот пользователь не из вашей команды";
  }

  return null;
}

export function averageReviewScore(review: {
  contribution: number;
  deadlines: number;
  communication: number;
  quality: number;
}): number {
  return (review.contribution + review.deadlines + review.communication + review.quality) / 4;
}

// Как меняется навык роли после того, как участника оценили:
//  - навык становится подтверждённым (verified) — его видела команда;
//  - если навыка не было, он появляется на минимальном уровне роли;
//  - за первую оценку в проекте со средним баллом от 4 уровень растёт на 1 (максимум 5).
//    Только за первую, чтобы несколько отзывов не поднимали уровень несколько раз.
export function skillAfterReview(
  previous: { levelNum: number } | undefined,
  context: { roleMinLevel: number; reviewAverage: number; isFirstReview: boolean }
): { levelNum: number; verified: true } {
  const baseLevel = previous?.levelNum ?? context.roleMinLevel;
  const bonus = context.isFirstReview && context.reviewAverage >= 4 ? 1 : 0;

  return { levelNum: Math.min(5, baseLevel + bonus), verified: true };
}
