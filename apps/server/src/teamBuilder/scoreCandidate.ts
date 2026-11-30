import type { Candidate, Role, ScoredCandidate } from "./types.js";

const W = { skills: 0.6, time: 0.2, reliability: 0.2 };
const UNVERIFIED_FACTOR = 0.6;
const NEWBIE_RELIABILITY = 0.6;

export const MIN_SCORE = 40;
export const MAX_ACTIVE_PROJECTS = 2;

export function scoreCandidate(role: Role, user: Candidate): ScoredCandidate {
  const reasons: string[] = [];
  let weighted = 0;
  let totalWeight = 0;

  for (const req of role.requirements) {
    totalWeight += req.weight;
    const us = user.skills.find((s) => s.skillId === req.skillId);

    if (!us) {
      reasons.push(`− нет навыка ${req.skillName}`);
      continue;
    }

    const levelFit = Math.min(us.level / req.minLevel, 1);
    const factor = us.verified ? 1 : UNVERIFIED_FACTOR;
    weighted += req.weight * levelFit * factor;

    if (levelFit >= 1 && us.verified) {
      reasons.push(`+ ${req.skillName} ${us.level}/5, подтверждён`);
    } else if (levelFit >= 1) {
      reasons.push(`~ ${req.skillName} ${us.level}/5, не подтверждён`);
    } else {
      reasons.push(`− ${req.skillName}: ${us.level} из нужных ${req.minLevel}`);
    }
  }

  const sSkills = totalWeight > 0 ? weighted / totalWeight : 0;

  const sTime =
    role.hoursPerWeek > 0 ? Math.min(user.hoursPerWeek / role.hoursPerWeek, 1) : 1;
  if (sTime < 1) {
    reasons.push(`− готов ${user.hoursPerWeek} ч/нед из ${role.hoursPerWeek}`);
  }

  const peer = user.avgPeerScore ?? 0;
  const sRel = peer > 0 ? peer / 5 : NEWBIE_RELIABILITY;
  reasons.push(peer > 0 ? `+ надёжность ${peer.toFixed(1)}/5` : "~ пока нет отзывов");

  const total = W.skills * sSkills + W.time * sTime + W.reliability * sRel;

  return {
    userId: user.id,
    fullName: user.fullName,
    score: Math.round(total * 100),
    parts: { sSkills, sTime, sRel },
    reasons,
  };
}

/** Рейтинг кандидатов на роль: отсекаем score < 40 и тех, кто уже в двух активных проектах. */
export function rankCandidates(
  role: Role,
  users: Candidate[],
  options: { minScore?: number; maxActiveProjects?: number } = {},
): ScoredCandidate[] {
  const minScore = options.minScore ?? MIN_SCORE;
  const maxActive = options.maxActiveProjects ?? MAX_ACTIVE_PROJECTS;

  return users
    .filter((u) => u.activeProjects < maxActive)
    .map((u) => scoreCandidate(role, u))
    .filter((c) => c.score >= minScore)
    .sort((a, b) => b.score - a.score);
}
