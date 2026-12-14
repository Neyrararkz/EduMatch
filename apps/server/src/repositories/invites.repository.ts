import { db } from "../config/database.js";

export type InviteRecord = {
  id: string;
  role_id: string;
  role_title: string;
  project_id: string;
  project_title: string;
  project_creator_id: string;
  project_creator_name: string;
  user_id: string;
  user_full_name: string;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  created_at: Date;
};

// Общий SELECT: приглашение вместе с ролью, проектом и приглашённым.
const inviteSelect = `
  SELECT
    i.id,
    i.role_id,
    r.title AS role_title,
    p.id AS project_id,
    p.title AS project_title,
    p.creator_id AS project_creator_id,
    c.full_name AS project_creator_name,
    i.user_id,
    u.full_name AS user_full_name,
    i.status,
    i.created_at
  FROM invites i
  JOIN project_roles r ON r.id = i.role_id
  JOIN projects p ON p.id = r.project_id
  JOIN users u ON u.id = i.user_id
  JOIN users c ON c.id = p.creator_id
`;

export async function findRoleInProject(
  projectId: string,
  roleId: string
): Promise<{ id: string; filled_by: string | null } | null> {
  const result = await db.query<{ id: string; filled_by: string | null }>(
    `
    SELECT r.id, pm.user_id AS filled_by
    FROM project_roles r
    LEFT JOIN project_members pm ON pm.role_id = r.id
    WHERE r.id = $1 AND r.project_id = $2
    `,
    [roleId, projectId]
  );

  return result.rows[0] ?? null;
}

// Создаёт приглашение. Если раньше его отклонили или отменили — приглашает заново.
// Возвращает null, если приглашение уже ждёт ответа или принято.
export async function upsertInvite(roleId: string, userId: string): Promise<string | null> {
  const result = await db.query<{ id: string }>(
    `
    INSERT INTO invites (role_id, user_id, direction, status)
    VALUES ($1, $2, 'invite', 'pending')
    ON CONFLICT (role_id, user_id, direction)
    DO UPDATE SET status = 'pending', created_at = NOW()
    WHERE invites.status IN ('rejected', 'cancelled')
    RETURNING id
    `,
    [roleId, userId]
  );

  return result.rows[0]?.id ?? null;
}

export async function findInviteById(inviteId: string): Promise<InviteRecord | null> {
  const result = await db.query<InviteRecord>(`${inviteSelect} WHERE i.id = $1`, [inviteId]);

  return result.rows[0] ?? null;
}

export async function findInvitesForUser(userId: string): Promise<InviteRecord[]> {
  const result = await db.query<InviteRecord>(
    `${inviteSelect} WHERE i.user_id = $1 ORDER BY i.created_at DESC`,
    [userId]
  );

  return result.rows;
}

export async function findInvitesForProject(projectId: string): Promise<InviteRecord[]> {
  const result = await db.query<InviteRecord>(
    `${inviteSelect} WHERE p.id = $1 ORDER BY i.created_at DESC`,
    [projectId]
  );

  return result.rows;
}

export async function countPendingInvitesForUser(userId: string): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM invites WHERE user_id = $1 AND status = 'pending'`,
    [userId]
  );

  return result.rows[0]?.count ?? 0;
}

export async function setInviteStatus(
  inviteId: string,
  status: "rejected" | "cancelled"
): Promise<void> {
  await db.query(`UPDATE invites SET status = $2 WHERE id = $1`, [inviteId, status]);
}

// Принятие приглашения — одна транзакция:
//  1) участник попадает в project_members с ролью (или получает роль, если уже в проекте);
//  2) приглашение -> accepted;
//  3) остальные ожидающие приглашения на эту роль отменяются.
// Если роль уже занята, уникальный индекс uq_project_members_role_id выдаст ошибку 23505.
export async function acceptInvite(invite: InviteRecord): Promise<void> {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `
      INSERT INTO project_members (project_id, user_id, member_role, role_id)
      VALUES ($1, $2, 'member', $3)
      ON CONFLICT (project_id, user_id) DO UPDATE SET role_id = EXCLUDED.role_id
      `,
      [invite.project_id, invite.user_id, invite.role_id]
    );

    await client.query(`UPDATE invites SET status = 'accepted' WHERE id = $1`, [invite.id]);

    await client.query(
      `
      UPDATE invites SET status = 'cancelled'
      WHERE role_id = $1 AND status = 'pending' AND id <> $2
      `,
      [invite.role_id, invite.id]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
