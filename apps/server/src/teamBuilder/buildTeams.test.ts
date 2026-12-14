import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTeams, type RoleCandidates } from "./buildTeams.js";
import type { ScoredCandidate } from "./types.js";

function c(userId: string, score: number): ScoredCandidate {
  return {
    userId,
    fullName: userId,
    score,
    parts: { sSkills: 1, sTime: 1, sRel: 1 },
    reasons: [],
  };
}

test("студент не занимает две роли", () => {
  const roles: RoleCandidates[] = [
    { roleId: "r1", roleTitle: "Frontend", candidates: [c("A", 90), c("B", 80)] },
    { roleId: "r2", roleTitle: "Backend", candidates: [c("A", 95), c("C", 70)] },
  ];
  const res = buildTeams(roles);
  assert.ok(res.ok);
  for (const team of res.teams) {
    const ids = team.members.map((m) => m.userId);
    assert.equal(new Set(ids).size, ids.length);
  }
  // лучший вариант: B на frontend, A на backend -> 0.7*87.5 + 0.3*80 = 85
  assert.deepEqual(
    res.teams[0]!.members.map((m) => m.userId),
    ["B", "A"],
  );
  assert.equal(res.teams[0]!.teamScore, 85);
});

test("незакрытая роль возвращает понятное сообщение", () => {
  const res = buildTeams([
    { roleId: "r1", roleTitle: "Frontend", candidates: [c("A", 90)] },
    { roleId: "r2", roleTitle: "Backend", candidates: [] },
  ]);
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.message, "Роль Backend не закрыта");
    assert.deepEqual(res.uncoveredRoles, ["Backend"]);
  }
});

test("штраф за слабое звено: 0.7*avg + 0.3*min", () => {
  const res = buildTeams([
    { roleId: "r1", roleTitle: "Frontend", candidates: [c("A", 100)] },
    { roleId: "r2", roleTitle: "Backend", candidates: [c("B", 60)] },
  ]);
  assert.ok(res.ok);
  assert.equal(res.teams[0]!.teamScore, 74); // а не 80 (простое среднее)
});

test("если на две роли один и тот же человек — вернуть сообщение, а не пустой результат", () => {
  const res = buildTeams([
    { roleId: "r1", roleTitle: "Frontend", candidates: [c("A", 90)] },
    { roleId: "r2", roleTitle: "Backend", candidates: [c("A", 85)] },
  ]);
  assert.equal(res.ok, false);
});

test("возвращает не больше 3 вариантов", () => {
  const res = buildTeams([
    { roleId: "r1", roleTitle: "Frontend", candidates: [c("A", 90), c("B", 85), c("C", 80), c("D", 75)] },
    { roleId: "r2", roleTitle: "Backend", candidates: [c("E", 90), c("F", 85), c("G", 80), c("H", 75)] },
  ]);
  assert.ok(res.ok);
  assert.equal(res.teams.length, 3);
});
