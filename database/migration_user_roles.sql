-- Роли пользователей: student / author / curator
-- Порядок: schema.sql -> seed_demo.sql -> migration_team_builder.sql -> seed_team_builder.sql -> этот файл
-- Миграцию можно запускать повторно.
BEGIN;

-- 1. Колонка роли. По умолчанию все новые пользователи — студенты.
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'student';

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('student', 'author', 'curator'));

-- 2. Кто уже создал проект, тот автор (иначе он потеряет право создавать проекты).
UPDATE users SET role = 'author'
WHERE role = 'student'
  AND id IN (SELECT creator_id FROM projects);

-- 3. Демо-куратор (пароль как у остальных демо-аккаунтов: Demo12345!).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO users (full_name, email, password_hash, about, role)
VALUES (
  'Куратор EduMatch',
  'curator@edumatch.demo',
  crypt('Demo12345!', gen_salt('bf')),
  'Демо-аккаунт куратора: управляет ролями и модерирует проекты.',
  'curator'
)
ON CONFLICT (email) DO UPDATE SET role = 'curator';

COMMIT;
