import {
  acceptInvite,
  findInviteById,
  findInvitesForProject,
  findInvitesForUser,
  findRoleInProject,
  setInviteStatus,
  upsertInvite,
  type InviteRecord,
} from "../repositories/invites.repository.js";
import { findPublicUserById } from "../repositories/users.repository.js";
import { AppError } from "../utils/app-error.js";
import { assertCanManageProject } from "./projects.service.js";
import { notifyAboutInvite, notifyAuthorAboutResponse } from "./telegramNotify.service.js";

// Код ошибки PostgreSQL «нарушение уникальности» (роль уже кем-то занята).
const PG_UNIQUE_VIOLATION = "23505";

export async function inviteToRole(
  projectId: string,
  roleId: string,
  managerId: string,
  targetUserId: string
): Promise<InviteRecord> {
  await assertCanManageProject(projectId, managerId);

  const role = await findRoleInProject(projectId, roleId);

  if (!role) {
    throw new AppError(404, "Role not found");
  }

  if (role.filled_by) {
    throw new AppError(409, "Эта роль уже занята");
  }

  const target = await findPublicUserById(targetUserId);

  if (!target) {
    throw new AppError(404, "User not found");
  }

  if (targetUserId === managerId) {
    throw new AppError(400, "Нельзя пригласить самого себя");
  }

  const inviteId = await upsertInvite(roleId, targetUserId);

  if (!inviteId) {
    throw new AppError(409, "Приглашение уже отправлено");
  }

  const invite = (await findInviteById(inviteId))!;

  // Приглашение уходит в Telegram с кнопками; результат записывается в журнал уведомлений.
  await notifyAboutInvite(invite);

  return invite;
}

export async function getProjectInvites(
  projectId: string,
  userId: string
): Promise<InviteRecord[]> {
  await assertCanManageProject(projectId, userId);

  return findInvitesForProject(projectId);
}

export async function getMyInvites(userId: string): Promise<InviteRecord[]> {
  return findInvitesForUser(userId);
}

// Ответить на приглашение может только тот, кого пригласили, и только пока оно ждёт ответа.
export async function respondToInvite(
  inviteId: string,
  userId: string,
  action: "accept" | "reject"
): Promise<InviteRecord> {
  const invite = await findInviteById(inviteId);

  if (!invite) {
    throw new AppError(404, "Invite not found");
  }

  if (invite.user_id !== userId) {
    throw new AppError(403, "Это приглашение адресовано не вам");
  }

  if (invite.status !== "pending") {
    throw new AppError(409, "На это приглашение уже ответили");
  }

  if (action === "reject") {
    await setInviteStatus(invite.id, "rejected");
  } else {
    try {
      await acceptInvite(invite);
    } catch (error) {
      if ((error as { code?: string }).code === PG_UNIQUE_VIOLATION) {
        throw new AppError(409, "Эта роль уже занята");
      }
      throw error;
    }
  }

  // Автор проекта узнаёт об ответе — неважно, ответили на сайте или в боте.
  await notifyAuthorAboutResponse(invite, action === "accept");

  return (await findInviteById(invite.id))!;
}
