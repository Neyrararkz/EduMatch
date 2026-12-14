import { apiRequest } from "./client";
import type {
  CreateProjectRoleInput,
  Invite,
  MatchingResponse,
  ProjectRole,
  ReviewInput,
  ReviewState,
} from "../types/team";

export function getProjectRoles(projectId: string, token: string) {
  return apiRequest<{ roles: ProjectRole[] }>(`/projects/${projectId}/roles`, {
    token,
  });
}

export function createProjectRole(
  projectId: string,
  input: CreateProjectRoleInput,
  token: string
) {
  return apiRequest<{ roles: ProjectRole[] }>(`/projects/${projectId}/roles`, {
    method: "POST",
    body: input,
    token,
  });
}

export function deleteProjectRole(projectId: string, roleId: string, token: string) {
  return apiRequest<{ message: string }>(`/projects/${projectId}/roles/${roleId}`, {
    method: "DELETE",
    token,
  });
}

export function getProjectMatching(projectId: string, token: string) {
  return apiRequest<MatchingResponse>(`/projects/${projectId}/matching`, {
    token,
  });
}

export function inviteToRole(projectId: string, roleId: string, userId: string, token: string) {
  return apiRequest<{ invite: Invite }>(`/projects/${projectId}/roles/${roleId}/invites`, {
    method: "POST",
    body: { userId },
    token,
  });
}

export function getProjectInvites(projectId: string, token: string) {
  return apiRequest<{ invites: Invite[] }>(`/projects/${projectId}/invites`, { token });
}

export function getMyInvites(token: string) {
  return apiRequest<{ invites: Invite[] }>("/invites/my", { token });
}

export function respondToInvite(inviteId: string, action: "accept" | "reject", token: string) {
  return apiRequest<{ invite: Invite }>(`/invites/${inviteId}`, {
    method: "PATCH",
    body: { action },
    token,
  });
}

export function getReviewState(projectId: string, token: string) {
  return apiRequest<ReviewState>(`/projects/${projectId}/reviews`, { token });
}

export function submitReview(projectId: string, input: ReviewInput, token: string) {
  return apiRequest<{ message: string }>(`/projects/${projectId}/reviews`, {
    method: "POST",
    body: input,
    token,
  });
}
