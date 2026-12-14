import type { ScoredCandidate } from "./types.js";

export interface RoleCandidates {
  roleId: string;
  roleTitle: string;
  candidates: ScoredCandidate[];
}

export interface TeamMember extends ScoredCandidate {
  roleId: string;
  roleTitle: string;
}

export interface TeamVariant {
  teamScore: number;
  members: TeamMember[];
}

export type BuildTeamsResult =
  | { ok: true; teams: TeamVariant[] }
  | { ok: false; message: string; uncoveredRoles: string[] };

export function buildTeams(
  roles: RoleCandidates[],
  topN = 4,
  variants = 3,
): BuildTeamsResult {
  if (roles.length === 0) {
    return { ok: false, message: "У проекта нет ролей", uncoveredRoles: [] };
  }

  const uncovered = roles.filter((r) => r.candidates.length === 0).map((r) => r.roleTitle);
  if (uncovered.length > 0) {
    return {
      ok: false,
      message: uncovered.map((title) => `Роль ${title} не закрыта`).join(". "),
      uncoveredRoles: uncovered,
    };
  }

  const pools = roles.map((r) => ({
    roleId: r.roleId,
    roleTitle: r.roleTitle,
    candidates: [...r.candidates].sort((a, b) => b.score - a.score).slice(0, topN),
  }));

  const results: TeamVariant[] = [];

  function walk(i: number, picked: TeamMember[], used: Set<string>): void {
    if (i === pools.length) {
      const scores = picked.map((p) => p.score);
      const avg = scores.reduce((sum, x) => sum + x, 0) / scores.length;
      // среднее + штраф за слабое звено
      const teamScore = Math.round(0.7 * avg + 0.3 * Math.min(...scores));
      results.push({ teamScore, members: [...picked] });
      return;
    }

    const pool = pools[i]!; // i < pools.length, проверено выше
    for (const c of pool.candidates) {
      if (used.has(c.userId)) continue; // один человек — одна роль
      used.add(c.userId);
      picked.push({ ...c, roleId: pool.roleId, roleTitle: pool.roleTitle });
      walk(i + 1, picked, used);
      picked.pop();
      used.delete(c.userId);
    }
  }

  walk(0, [], new Set());

  if (results.length === 0) {
    return {
      ok: false,
      message: "Не удалось собрать команду без повторов: на роли претендуют одни и те же студенты",
      uncoveredRoles: [],
    };
  }

  results.sort((a, b) => b.teamScore - a.teamScore);
  return { ok: true, teams: results.slice(0, variants) };
}
