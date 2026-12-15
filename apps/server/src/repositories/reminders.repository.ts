import { db } from "../config/database.js";

export type DeadlineReminder = {
  project_id: string;
  project_title: string;
  user_id: string;
  days_left: number;
};

// Участники и автор незавершённых проектов, у которых дедлайн от сегодня до +days дней.
// UNION убирает дубли, если автор есть и в project_members.
export async function findUpcomingDeadlines(days: number): Promise<DeadlineReminder[]> {
  const result = await db.query<DeadlineReminder>(
    `
    SELECT p.id AS project_id, p.title AS project_title, pm.user_id,
           (p.deadline - CURRENT_DATE)::int AS days_left
    FROM projects p
    JOIN project_members pm ON pm.project_id = p.id
    WHERE p.status IN ('open', 'in_progress')
      AND p.deadline BETWEEN CURRENT_DATE AND CURRENT_DATE + $1::int
    UNION
    SELECT p.id, p.title, p.creator_id, (p.deadline - CURRENT_DATE)::int
    FROM projects p
    WHERE p.status IN ('open', 'in_progress')
      AND p.deadline BETWEEN CURRENT_DATE AND CURRENT_DATE + $1::int
    `,
    [days]
  );

  return result.rows;
}

// Приглашения, которые висят без ответа дольше hours часов.
export async function findStaleInviteIds(hours: number): Promise<string[]> {
  const result = await db.query<{ id: string }>(
    `
    SELECT id FROM invites
    WHERE status = 'pending'
      AND direction = 'invite'
      AND created_at < NOW() - make_interval(hours => $1::int)
    `,
    [hours]
  );

  return result.rows.map((row) => row.id);
}
