// Запуск: pnpm demo:team [projectId]
import { db } from "../config/database.js";
import { buildTeams } from "./buildTeams.js";
import { loadCandidates, loadRoles } from "./loadCandidates.js";
import { rankCandidates } from "./scoreCandidate.js";

// по умолчанию — проект «Сервис аренды» из seed_team_builder.sql
const projectId = process.argv[2] ?? "00000000-0000-4000-8000-000000000801";

async function main(): Promise<void> {
  const [roles, users] = await Promise.all([loadRoles(projectId), loadCandidates(projectId)]);

  const ranked = roles.map((role) => ({
    roleId: role.id,
    roleTitle: role.title,
    candidates: rankCandidates(role, users),
  }));

  for (const r of ranked) {
    console.log(`\n=== ${r.roleTitle}: топ-5 ===`);
    for (const c of r.candidates.slice(0, 5)) {
      console.log(`${c.score}%  ${c.fullName}`);
      c.reasons.forEach((reason) => console.log(`      ${reason}`));
    }
  }

  const result = buildTeams(ranked);
  if (!result.ok) {
    console.log(`\n${result.message}`);
    return;
  }

  result.teams.forEach((team, i) => {
    console.log(`\n--- Вариант ${i + 1}: teamScore ${team.teamScore} ---`);
    team.members.forEach((m) => console.log(`${m.roleTitle}: ${m.fullName} (${m.score}%)`));
  });
}

main()
  .catch(console.error)
  .finally(() => db.end());
