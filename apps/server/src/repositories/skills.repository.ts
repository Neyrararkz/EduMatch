import { db } from "../config/database.js";
import { keepsVerification, levelNumToText } from "../utils/skillLevels.js";

export type SkillRecord = {
  id: string;
  name: string;
  created_at: Date;
};

export type UserSkillRecord = {
  id: string;
  name: string;
  level: string;
  level_num: number;
  evidence_type: string;
  evidence_url: string | null;
  verified: boolean;
};

export type UpdateUserSkillInput = {
  skillId: string;
  levelNum: number;
  evidenceType: string;
  evidenceUrl: string | null;
};

export async function findAllSkills(): Promise<SkillRecord[]> {
  const result = await db.query<SkillRecord>(
    `
    SELECT id, name, created_at
    FROM skills
    ORDER BY name ASC
    `
  );

  return result.rows;
}

export async function findUserSkills(
  userId: string
): Promise<UserSkillRecord[]> {
  const result = await db.query<UserSkillRecord>(
    `
    SELECT
      s.id,
      s.name,
      us.level,
      us.level_num,
      us.evidence_type,
      us.evidence_url,
      us.verified
    FROM user_skills us
    JOIN skills s ON s.id = us.skill_id
    WHERE us.user_id = $1
    ORDER BY s.name ASC
    `,
    [userId]
  );

  return result.rows;
}

// Полностью заменяет список навыков пользователя.
// Перед удалением запоминаем старые уровни и подтверждения,
// чтобы verified не пропадал при каждом сохранении профиля.
export async function replaceUserSkills(
  userId: string,
  skills: UpdateUserSkillInput[]
): Promise<UserSkillRecord[]> {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const previousResult = await client.query<{
      skill_id: string;
      level_num: number;
      verified: boolean;
    }>(
      `
      SELECT skill_id, level_num, verified
      FROM user_skills
      WHERE user_id = $1
      FOR UPDATE
      `,
      [userId]
    );

    const previousBySkill = new Map(
      previousResult.rows.map((row) => [row.skill_id, row])
    );

    await client.query(
      `
      DELETE FROM user_skills
      WHERE user_id = $1
      `,
      [userId]
    );

    for (const skill of skills) {
      await client.query(
        `
        INSERT INTO user_skills (
          user_id,
          skill_id,
          level,
          level_num,
          evidence_type,
          evidence_url,
          verified
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id, skill_id)
        DO UPDATE SET
          level = EXCLUDED.level,
          level_num = EXCLUDED.level_num,
          evidence_type = EXCLUDED.evidence_type,
          evidence_url = EXCLUDED.evidence_url,
          verified = EXCLUDED.verified
        `,
        [
          userId,
          skill.skillId,
          levelNumToText(skill.levelNum),
          skill.levelNum,
          skill.evidenceType,
          skill.evidenceUrl,
          keepsVerification(previousBySkill.get(skill.skillId), skill.levelNum),
        ]
      );
    }

    await client.query("COMMIT");

    return findUserSkills(userId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
