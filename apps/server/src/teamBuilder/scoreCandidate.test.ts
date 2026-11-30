import assert from "node:assert/strict";
import { test } from "node:test";
import { rankCandidates, scoreCandidate } from "./scoreCandidate.js";
import type { Candidate, Role } from "./types.js";

const role: Role = {
  id: "r1",
  title: "Frontend",
  hoursPerWeek: 10,
  requirements: [{ skillId: "react", skillName: "React", minLevel: 4, weight: 3 }],
};

function user(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: "u1",
    fullName: "Тест",
    hoursPerWeek: 10,
    avgPeerScore: 5,
    activeProjects: 0,
    skills: [{ skillId: "react", level: 4, verified: true }],
    ...overrides,
  };
}

test("идеальный кандидат получает 100 и объяснение", () => {
  const res = scoreCandidate(role, user());
  assert.equal(res.score, 100);
  assert.ok(res.reasons.some((r) => r.startsWith("+ React 4/5, подтверждён")));
});

test("подтверждённый навык даёт больший score, чем такой же неподтверждённый", () => {
  const verified = scoreCandidate(role, user());
  const unverified = scoreCandidate(
    role,
    user({ skills: [{ skillId: "react", level: 4, verified: false }] }),
  );
  assert.ok(verified.score > unverified.score);
  assert.ok(unverified.reasons.some((r) => r.includes("не подтверждён")));
});

test("нет навыка и мало часов — причины со знаком «−»", () => {
  const res = scoreCandidate(role, user({ skills: [], hoursPerWeek: 5 }));
  assert.ok(res.reasons.includes("− нет навыка React"));
  assert.ok(res.reasons.some((r) => r.startsWith("− готов 5 ч/нед")));
});

test("новичок без отзывов получает надёжность 0.6", () => {
  const res = scoreCandidate(role, user({ avgPeerScore: null }));
  assert.equal(res.parts.sRel, 0.6);
  assert.ok(res.reasons.includes("~ пока нет отзывов"));
});

test("rankCandidates отсекает score < 40 и занятых в двух проектах, сортирует по убыванию", () => {
  const good = user({ id: "good" });
  const busy = user({ id: "busy", activeProjects: 2 });
  const weak = user({ id: "weak", skills: [], hoursPerWeek: 1, avgPeerScore: null });
  const mid = user({ id: "mid", skills: [{ skillId: "react", level: 4, verified: false }] });

  const ranked = rankCandidates(role, [mid, busy, weak, good]);
  assert.deepEqual(
    ranked.map((c) => c.userId),
    ["good", "mid"],
  );
});
