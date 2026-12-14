import { db } from "../config/database.js";

export type CreateProjectRoleInput = {
  title: string;
  hoursPerWeek: number;
  requirements: { skillId: string; minLevel: number; weight: number }[];
};

// Роль и её требования создаются в одной транзакции:
// роль без требований в подборе бессмысленна.
export async function createProjectRole(
  projectId: string,
  input: CreateProjectRoleInput
): Promise<string> {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const roleResult = await client.query<{ id: string }>(
      `
      INSERT INTO project_roles (project_id, title, hours_per_week)
      VALUES ($1, $2, $3)
      RETURNING id
      `,
      [projectId, input.title, input.hoursPerWeek]
    );

    const roleId = roleResult.rows[0]!.id;

    for (const requirement of input.requirements) {
      await client.query(
        `
        INSERT INTO role_requirements (role_id, skill_id, min_level, weight)
        VALUES ($1, $2, $3, $4)
        `,
        [roleId, requirement.skillId, requirement.minLevel, requirement.weight]
      );
    }

    await client.query("COMMIT");

    return roleId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// project_id в условии не даёт удалить роль чужого проекта, подставив её id.
export async function deleteProjectRole(
  projectId: string,
  roleId: string
): Promise<boolean> {
  const result = await db.query(
    `
    DELETE FROM project_roles
    WHERE id = $1 AND project_id = $2
    `,
    [roleId, projectId]
  );

  return (result.rowCount ?? 0) > 0;
}
