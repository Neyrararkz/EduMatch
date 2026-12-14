-- Приглашения в команду и утверждённый состав
-- Порядок: ... -> migration_user_roles.sql -> этот файл. Можно запускать повторно.
BEGIN;

-- 1. Утверждённый состав хранится в project_members: у участника появляется роль проекта.
--    Если роль удалят, участник остаётся в проекте, но без роли.
ALTER TABLE project_members
  ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES project_roles(id) ON DELETE SET NULL;

-- Одну роль может занимать только один человек.
CREATE UNIQUE INDEX IF NOT EXISTS uq_project_members_role_id
  ON project_members(role_id)
  WHERE role_id IS NOT NULL;

-- 2. team_members из migration_team_builder.sql больше не нужна:
--    состав уже есть в project_members (на нём работают чат и карточка проекта).
DROP TABLE IF EXISTS team_members;

COMMIT;
