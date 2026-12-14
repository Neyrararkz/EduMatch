export const USER_ROLES = ["student", "author", "curator"] as const;

export type UserRole = (typeof USER_ROLES)[number];

// При регистрации куратором стать нельзя — эту роль выдаёт только другой куратор.
export const SELF_REGISTER_ROLES = ["student", "author"] as const;

export function canCreateProject(role: UserRole): boolean {
  return role === "author" || role === "curator";
}

// Управлять проектом (удалять, задавать роли, смотреть подбор) может его создатель или куратор.
export function canManageProject(
  user: { id: string; role: UserRole },
  project: { creator_id: string }
): boolean {
  return user.id === project.creator_id || user.role === "curator";
}

// Куратор не может менять роль сам себе, иначе можно остаться без кураторов.
export function canChangeRole(actorId: string, targetUserId: string): boolean {
  return actorId !== targetUserId;
}
