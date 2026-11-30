-- Smart Team Builder: миграция (дополняет schema.sql, ничего существующего не удаляет)
-- Порядок: schema.sql -> seed_demo.sql -> этот файл -> seed_team_builder.sql
BEGIN;

-- 1. Новые таблицы пересоздаются (миграцию можно запускать повторно)
DROP TABLE IF EXISTS peer_reviews CASCADE;
DROP TABLE IF EXISTS team_members CASCADE;
DROP TABLE IF EXISTS invites CASCADE;
DROP TABLE IF EXISTS role_requirements CASCADE;
DROP TABLE IF EXISTS project_roles CASCADE;
DROP TABLE IF EXISTS user_availability CASCADE;

-- 2. skills: категория + новые навыки (было 14, станет 20)
ALTER TABLE skills ADD COLUMN IF NOT EXISTS category VARCHAR(40);

INSERT INTO skills (name) VALUES
  ('SQL'), ('Cisco'), ('Testing'), ('Project Management'), ('Kubernetes'), ('Vue')
ON CONFLICT (name) DO NOTHING;

UPDATE skills SET category = CASE
  WHEN name IN ('React', 'TypeScript', 'Vue')                          THEN 'Frontend'
  WHEN name IN ('Node.js', 'Express', 'Go', 'Python', 'Java', 'C++')   THEN 'Backend'
  WHEN name IN ('PostgreSQL', 'Redis', 'SQL')                          THEN 'Database'
  WHEN name IN ('Figma', 'UI/UX')                                      THEN 'Design'
  WHEN name IN ('Docker', 'Kubernetes', 'Cisco', 'Git')                THEN 'DevOps'
  ELSE 'Management & QA'
END;

-- 3. user_skills: числовой уровень 1-5 и подтверждение.
-- Старая колонка level (beginner/intermediate/advanced) остаётся, чтобы не сломать текущее приложение.
ALTER TABLE user_skills
  ADD COLUMN IF NOT EXISTS level_num SMALLINT NOT NULL DEFAULT 3 CHECK (level_num BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS evidence_type VARCHAR(20) NOT NULL DEFAULT 'none'
    CHECK (evidence_type IN ('none', 'github', 'portfolio', 'certificate', 'peer_review')),
  ADD COLUMN IF NOT EXISTS evidence_url TEXT,
  ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE user_skills SET level_num = CASE level
  WHEN 'beginner' THEN 2
  WHEN 'intermediate' THEN 3
  WHEN 'advanced' THEN 4
  WHEN 'expert' THEN 5
  ELSE 3
END;

-- 4. Новые таблицы
CREATE TABLE user_availability (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  hours_per_week INTEGER NOT NULL CHECK (hours_per_week BETWEEN 0 AND 60)
);

CREATE TABLE project_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(80) NOT NULL,
  hours_per_week INTEGER NOT NULL CHECK (hours_per_week > 0)
);

CREATE TABLE role_requirements (
  role_id UUID NOT NULL REFERENCES project_roles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  min_level SMALLINT NOT NULL CHECK (min_level BETWEEN 1 AND 5),
  weight SMALLINT NOT NULL DEFAULT 1 CHECK (weight BETWEEN 1 AND 3),
  PRIMARY KEY (role_id, skill_id)
);

CREATE TABLE invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES project_roles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  direction VARCHAR(10) NOT NULL CHECK (direction IN ('invite', 'apply')),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role_id, user_id, direction)
);

CREATE TABLE team_members (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  role_id UUID NOT NULL UNIQUE REFERENCES project_roles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (project_id, user_id)
);

CREATE TABLE peer_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contribution SMALLINT NOT NULL CHECK (contribution BETWEEN 1 AND 5),
  deadlines SMALLINT NOT NULL CHECK (deadlines BETWEEN 1 AND 5),
  communication SMALLINT NOT NULL CHECK (communication BETWEEN 1 AND 5),
  quality SMALLINT NOT NULL CHECK (quality BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (author_id <> target_id),
  UNIQUE (project_id, author_id, target_id)
);

CREATE INDEX idx_project_roles_project_id ON project_roles(project_id);
CREATE INDEX idx_role_requirements_skill_id ON role_requirements(skill_id);
CREATE INDEX idx_invites_role_id ON invites(role_id);
CREATE INDEX idx_invites_user_id ON invites(user_id);
CREATE INDEX idx_peer_reviews_target_id ON peer_reviews(target_id);

COMMIT;
