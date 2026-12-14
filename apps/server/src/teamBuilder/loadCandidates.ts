import { db } from "../config/database.js";
import type { Candidate, Role } from "./types.js";

export async function loadRoles(projectId: string): Promise<Role[]> {
  const { rows } = await db.query(
    `SELECT r.id, r.title, r.hours_per_week,
            COALESCE(
              json_agg(json_build_object(
                'skillId', rr.skill_id,
                'skillName', s.name,
                'minLevel', rr.min_level,
                'weight', rr.weight
              )) FILTER (WHERE rr.skill_id IS NOT NULL),
              '[]'
            ) AS requirements
     FROM project_roles r
     LEFT JOIN role_requirements rr ON rr.role_id = r.id
     LEFT JOIN skills s ON s.id = rr.skill_id
     WHERE r.project_id = $1
     GROUP BY r.id
     ORDER BY r.title`,
    [projectId],
  );

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    hoursPerWeek: Number(r.hours_per_week),
    requirements: r.requirements,
  }));
}

/** Все пользователи, кроме куратора, автора проекта и тех, кто уже в этом проекте. */
export async function loadCandidates(projectId: string): Promise<Candidate[]> {
  const { rows } = await db.query(
    `SELECT u.id, u.full_name,
            COALESCE(a.hours_per_week, 0) AS hours_per_week,
            (SELECT AVG((pr.contribution + pr.deadlines + pr.communication + pr.quality) / 4.0)
               FROM peer_reviews pr WHERE pr.target_id = u.id) AS avg_peer_score,
            (SELECT COUNT(*) FROM project_members pm
               JOIN projects p ON p.id = pm.project_id
              WHERE pm.user_id = u.id AND p.status = 'in_progress') AS active_projects,
            COALESCE(
              (SELECT json_agg(json_build_object(
                        'skillId', us.skill_id, 'level', us.level_num, 'verified', us.verified))
                 FROM user_skills us WHERE us.user_id = u.id),
              '[]'
            ) AS skills
     FROM users u
     LEFT JOIN user_availability a ON a.user_id = u.id
     WHERE u.role <> 'curator'
       AND u.id <> (SELECT creator_id FROM projects WHERE id = $1)
       AND NOT EXISTS (
         SELECT 1 FROM project_members pm WHERE pm.project_id = $1 AND pm.user_id = u.id
       )`,
    [projectId],
  );

  return rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    hoursPerWeek: Number(r.hours_per_week),
    avgPeerScore: r.avg_peer_score === null ? null : Number(r.avg_peer_score),
    activeProjects: Number(r.active_projects),
    skills: r.skills,
  }));
}
