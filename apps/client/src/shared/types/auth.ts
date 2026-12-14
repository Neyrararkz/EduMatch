export type UserRole = "student" | "author" | "curator";

export const roleLabels: Record<UserRole, string> = {
  student: "Студент",
  author: "Автор проектов",
  curator: "Куратор",
};

export type User = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  avatar_url: string | null;
  about: string | null;
  university: string | null;
  course: number | null;
  hours_per_week: number | null;
  telegram_linked: boolean;
  telegram_notifications: boolean;
  rating: string | null;
  created_at: string;
  updated_at: string;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
};