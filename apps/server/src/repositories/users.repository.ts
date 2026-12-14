import { db } from "../config/database.js";
import { type UserRole } from "../utils/roles.js";

export type UserRecord = {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  avatar_url: string | null;
  about: string | null;
  university: string | null;
  course: number | null;
  rating: string | null;
  hours_per_week: number | null;
  telegram_linked: boolean;
  telegram_notifications: boolean;
  created_at: Date;
  updated_at: Date;
};

export type PublicUser = Omit<UserRecord, "password_hash">;

export type CreateUserInput = {
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  university?: string | undefined;
  course?: number | undefined;
};

export type UpdateUserInput = {
  fullName?: string | undefined;
  avatarUrl?: string | undefined;
  about?: string | undefined;
  university?: string | undefined;
  course?: number | undefined;
};

const publicUserFields = `
  id,
  full_name,
  email,
  role,
  avatar_url,
  about,
  university,
  course,
  rating,
  (SELECT hours_per_week FROM user_availability a WHERE a.user_id = users.id) AS hours_per_week,
  (telegram_chat_id IS NOT NULL) AS telegram_linked,
  telegram_notifications,
  created_at,
  updated_at
`;

// Сколько часов в неделю пользователь готов тратить на проект (нужно для подбора).
export async function upsertUserAvailability(
  userId: string,
  hoursPerWeek: number
): Promise<void> {
  await db.query(
    `
    INSERT INTO user_availability (user_id, hours_per_week)
    VALUES ($1, $2)
    ON CONFLICT (user_id) DO UPDATE SET hours_per_week = EXCLUDED.hours_per_week
    `,
    [userId, hoursPerWeek]
  );
}

export async function findAllPublicUsers(): Promise<PublicUser[]> {
  const result = await db.query<PublicUser>(
    `
    SELECT ${publicUserFields}
    FROM users
    ORDER BY created_at DESC
    `
  );

  return result.rows;
}

export async function findUserByEmail(
  email: string
): Promise<UserRecord | null> {
  const result = await db.query<UserRecord>(
    `
    SELECT ${publicUserFields}, password_hash
    FROM users
    WHERE email = $1
    `,
    [email.toLowerCase()]
  );

  return result.rows[0] ?? null;
}

export async function findPublicUserById(
  userId: string
): Promise<PublicUser | null> {
  const result = await db.query<PublicUser>(
    `
    SELECT ${publicUserFields}
    FROM users
    WHERE id = $1
    `,
    [userId]
  );

  return result.rows[0] ?? null;
}

export async function createUser(input: CreateUserInput): Promise<PublicUser> {
  const result = await db.query<PublicUser>(
    `
    INSERT INTO users (
      full_name,
      email,
      password_hash,
      role,
      university,
      course
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING ${publicUserFields}
    `,
    [
      input.fullName,
      input.email.toLowerCase(),
      input.passwordHash,
      input.role,
      input.university ?? null,
      input.course ?? null,
    ]
  );

  const user = result.rows[0];

  if (!user) {
    throw new Error("Failed to create user");
  }

  return user;
}

export async function updatePublicUserById(
  userId: string,
  input: UpdateUserInput
): Promise<PublicUser | null> {
  const result = await db.query<PublicUser>(
    `
    UPDATE users
    SET
      full_name = COALESCE($2, full_name),
      avatar_url = COALESCE($3, avatar_url),
      about = COALESCE($4, about),
      university = COALESCE($5, university),
      course = COALESCE($6, course),
      updated_at = NOW()
    WHERE id = $1
    RETURNING ${publicUserFields}
    `,
    [
      userId,
      input.fullName ?? null,
      input.avatarUrl ?? null,
      input.about ?? null,
      input.university ?? null,
      input.course ?? null,
    ]
  );

  return result.rows[0] ?? null;
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<PublicUser | null> {
  const result = await db.query<PublicUser>(
    `
    UPDATE users
    SET role = $2, updated_at = NOW()
    WHERE id = $1
    RETURNING ${publicUserFields}
    `,
    [userId, role]
  );

  return result.rows[0] ?? null;
}

export async function deleteUserById(userId: string): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `
    DELETE FROM users
    WHERE id = $1
    RETURNING id
    `,
    [userId]
  );

  return Boolean(result.rows[0]);
}