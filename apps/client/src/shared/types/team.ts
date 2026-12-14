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
