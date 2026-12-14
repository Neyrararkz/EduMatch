import { db } from "../config/database.js";
import { levelNumToText } from "../utils/skillLevels.js";
import { averageReviewScore, skillAfterReview } from "../utils/teamRules.js";

export type TeamMemberForReview = {
  user_id: string;
  full_name: string;
  role_title: string | null;
};

export type ReviewInput = {
  projectId: string;
  authorId: string;
  targetId: string;
  contribution: number;
  deadlines: number;
  communication: number;
  quality: number;
  comment?: string | undefined;
};

export async function findTeamMembers(projectId: string): Promise<TeamMemberForReview[]> {
  const result = await db.query<TeamMemberForReview>(
    `
    SELECT pm.user_id, u.full_name, r.title AS role_title
    FROM project_members pm
    JOIN users u ON u.id = pm.user_id
    LEFT JOIN project_roles r ON r.id = pm.role_id
    WHERE pm.project_id = $1
    ORDER BY u.full_name
    `,
    [projectId]
  );

  return result.rows;
}

export async function findReviewedTargetIds(
  projectId: string,
  authorId: string
): Promise<string[]> {
  const result = await db.query<{ target_id: string }>(
    `SELECT target_id FROM peer_reviews WHERE project_id = $1 AND author_id = $2`,
    [projectId, authorId]
  );

  return result.rows.map((row) => row.target_id);
}

// Сохраняет отзыв и сразу пересчитывает навыки оценённого (одна транзакция):
// навыки его роли в проекте становятся verified, уровень может вырасти (см. skillAfterReview).
// Возвращает null, если этот автор уже оценивал этого участника в этом проекте.
export async function createReviewAndUpdateSkills(input: ReviewInput): Promise<string | null> {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const inserted = await client.query<{ id: string }>(
      `
      INSERT INTO peer_reviews
        (project_id, author_id, target_id, contribution, deadlines, communication, quality, comment)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (project_id, author_id, target_id) DO NOTHING
      RETURNING id
      `,
      [
        input.projectId,
        input.authorId,
        input.targetId,
        input.contribution,
        input.deadlines,
        input.communication,
        input.quality,
        input.comment ?? null,
      ]
    );

    const reviewId = inserted.rows[0]?.id;

    if (!reviewId) {
      await client.query("ROLLBACK");
      return null;
    }

    const countResult = await client.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM peer_reviews WHERE project_id = $1 AND target_id = $2`,
      [input.projectId, input.targetId]
    );
    const isFirstReview = countResult.rows[0]?.count === 1;
    const reviewAverage = averageReviewScore(input);

    // Навыки, которые требовала роль участника в этом проекте, и его текущие уровни.
    const skillsResult = await client.query<{
      skill_id: string;
      min_level: number;
      level_num: number | null;
    }>(
      `
      SELECT rr.skill_id, rr.min_level, us.level_num
      FROM project_members pm
      JOIN role_requirements rr ON rr.role_id = pm.role_id
      LEFT JOIN user_skills us ON us.user_id = pm.user_id AND us.skill_id = rr.skill_id
      WHERE pm.project_id = $1 AND pm.user_id = $2
      `,
      [input.projectId, input.targetId]
    );

    for (const skill of skillsResult.rows) {
      const next = skillAfterReview(
        skill.level_num === null ? undefined : { levelNum: skill.level_num },
        { roleMinLevel: skill.min_level, reviewAverage, isFirstReview }
      );

      // Новый навык получает тип доказательства peer_review; у существующего
      // доказательство (например, ссылка на GitHub) не трогаем.
      await client.query(
        `
        INSERT INTO user_skills (user_id, skill_id, level, level_num, evidence_type, verified)
        VALUES ($1, $2, $3, $4, 'peer_review', TRUE)
        ON CONFLICT (user_id, skill_id) DO UPDATE SET
          level = EXCLUDED.level,
          level_num = EXCLUDED.level_num,
          verified = TRUE
        `,
        [input.targetId, skill.skill_id, levelNumToText(next.levelNum), next.levelNum]
      );
    }

    await client.query("COMMIT");

    return reviewId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
