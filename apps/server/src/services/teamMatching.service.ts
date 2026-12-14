import {
  createProjectRole,
  deleteProjectRole,
} from "../repositories/projectRoles.repository.js";
import { buildTeams, type BuildTeamsResult } from "../teamBuilder/buildTeams.js";
import { loadCandidates, loadRoles } from "../teamBuilder/loadCandidates.js";
import { rankCandidates } from "../teamBuilder/scoreCandidate.js";
import type { Role, ScoredCandidate } from "../teamBuilder/types.js";
import { AppError } from "../utils/app-error.js";
import { type CreateProjectRoleBody } from "../validators/projectRole.validator.js";
import { assertCanManageProject, getProject } from "./projects.service.js";

// Сколько лучших кандидатов на роль отдаём в интерфейс.
const TOP_CANDIDATES = 10;

export type MatchingResult = {
  roles: {
    roleId: string;
    roleTitle: string;
    hoursPerWeek: number;
    candidates: ScoredCandidate[];
  }[];
  teams: BuildTeamsResult;
};

// Роли проекта видны всем авторизованным: студент видит, кого ищут.
export async function getProjectRoles(projectId: string): Promise<Role[]> {
  await getProject(projectId); // 404, если проекта нет

  return loadRoles(projectId);
}

export async function addProjectRole(
  projectId: string,
  userId: string,
  input: CreateProjectRoleBody
): Promise<Role[]> {
  await assertCanManageProject(projectId, userId);
  await createProjectRole(projectId, input);

  return loadRoles(projectId);
}

export async function removeProjectRole(
  projectId: string,
  roleId: string,
  userId: string
): Promise<void> {
  await assertCanManageProject(projectId, userId);

  const deleted = await deleteProjectRole(projectId, roleId);

  if (!deleted) {
    throw new AppError(404, "Role not found");
  }
}

// Подбор: для каждой роли — рейтинг кандидатов с причинами,
// затем 3 варианта команды без повторов (логика в teamBuilder/).
export async function getProjectMatching(
  projectId: string,
  userId: string
): Promise<MatchingResult> {
  await assertCanManageProject(projectId, userId);

  const [roles, candidates] = await Promise.all([
    loadRoles(projectId),
    loadCandidates(projectId),
  ]);

  const ranked = roles.map((role) => ({
    roleId: role.id,
    roleTitle: role.title,
    hoursPerWeek: role.hoursPerWeek,
    candidates: rankCandidates(role, candidates),
  }));

  return {
    roles: ranked.map((role) => ({
      ...role,
      candidates: role.candidates.slice(0, TOP_CANDIDATES),
    })),
    teams: buildTeams(ranked),
  };
}
