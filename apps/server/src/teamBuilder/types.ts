export interface Requirement {
  skillId: string;
  skillName: string;
  minLevel: number; // 1-5
  weight: number; // 1-3
}

export interface Role {
  id: string;
  title: string;
  hoursPerWeek: number;
  requirements: Requirement[];
}

export interface CandidateSkill {
  skillId: string;
  level: number; // 1-5
  verified: boolean;
}

export interface Candidate {
  id: string;
  fullName: string;
  hoursPerWeek: number;
  avgPeerScore: number | null; // среднее по peer review (1-5), null = отзывов нет
  activeProjects: number;
  skills: CandidateSkill[];
}

export interface ScoredCandidate {
  userId: string;
  fullName: string;
  score: number; // 0-100
  parts: { sSkills: number; sTime: number; sRel: number };
  reasons: string[]; // "+ ...", "~ ...", "− ..."
}
