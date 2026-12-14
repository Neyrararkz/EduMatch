import {
  createReviewAndUpdateSkills,
  findReviewedTargetIds,
  findTeamMembers,
} from "../repositories/reviews.repository.js";
import { AppError } from "../utils/app-error.js";
import { getReviewError } from "../utils/teamRules.js";
import { type CreateReviewBody } from "../validators/invite.validator.js";
import { getProject } from "./projects.service.js";

export type ReviewState = {
  canReview: boolean;
  teammates: { userId: string; fullName: string; roleTitle: string | null; reviewed: boolean }[];
};

// Кого текущий пользователь может оценить в проекте и кого уже оценил.
export async function getReviewState(projectId: string, userId: string): Promise<ReviewState> {
  const project = await getProject(projectId);
  const [members, reviewedIds] = await Promise.all([
    findTeamMembers(projectId),
    findReviewedTargetIds(projectId, userId),
  ]);

  const isMember = members.some((member) => member.user_id === userId);

  return {
    canReview: project.status === "completed" && isMember,
    teammates: isMember
      ? members
          .filter((member) => member.user_id !== userId)
          .map((member) => ({
            userId: member.user_id,
            fullName: member.full_name,
            roleTitle: member.role_title,
            reviewed: reviewedIds.includes(member.user_id),
          }))
      : [],
  };
}

export async function submitReview(
  projectId: string,
  authorId: string,
  input: CreateReviewBody
): Promise<void> {
  const project = await getProject(projectId);
  const members = await findTeamMembers(projectId);

  const reviewError = getReviewError({
    projectStatus: project.status,
    authorId,
    targetId: input.targetId,
    memberIds: members.map((member) => member.user_id),
  });

  if (reviewError) {
    throw new AppError(403, reviewError);
  }

  const reviewId = await createReviewAndUpdateSkills({ projectId, authorId, ...input });

  if (!reviewId) {
    throw new AppError(409, "Вы уже оценили этого участника");
  }
}
