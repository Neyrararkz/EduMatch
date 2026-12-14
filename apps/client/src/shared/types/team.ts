export type RoleRequirement = {
  skillId: string;
  skillName: string;
  minLevel: number;
  weight: number;
};

export type ProjectRole = {
  id: string;
  title: string;
  hoursPerWeek: number;
  requirements: RoleRequirement[];
};

export type CreateProjectRoleInput = {
  title: string;
  hoursPerWeek: number;
  requirements: { skillId: string; minLevel: number; weight: number }[];
};

export type ScoredCandidate = {
  userId: string;
  fullName: string;
  score: number;
  reasons: string[];
};

export type TeamVariant = {
  teamScore: number;
  members: (ScoredCandidate & { roleId: string; roleTitle: string })[];
};

export type MatchingResponse = {
  roles: {
    roleId: string;
    roleTitle: string;
    hoursPerWeek: number;
    candidates: ScoredCandidate[];
  }[];
  teams:
    | { ok: true; teams: TeamVariant[] }
    | { ok: false; message: string; uncoveredRoles: string[] };
};

export type InviteStatus = "pending" | "accepted" | "rejected" | "cancelled";

export type Invite = {
  id: string;
  role_id: string;
  role_title: string;
  project_id: string;
  project_title: string;
  user_id: string;
  user_full_name: string;
  status: InviteStatus;
  created_at: string;
};

export const inviteStatusLabels: Record<InviteStatus, string> = {
  pending: "ждёт ответа",
  accepted: "принято",
  rejected: "отклонено",
  cancelled: "отменено (роль занята)",
};

export type ReviewState = {
  canReview: boolean;
  teammates: { userId: string; fullName: string; roleTitle: string | null; reviewed: boolean }[];
};

export type ReviewInput = {
  targetId: string;
  contribution: number;
  deadlines: number;
  communication: number;
  quality: number;
  comment?: string;
};
