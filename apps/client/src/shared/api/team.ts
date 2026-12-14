import { apiRequest } from "./client";
import type { CreateProjectRoleInput, MatchingResponse, ProjectRole } from "../types/team";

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
