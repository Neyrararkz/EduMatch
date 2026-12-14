-- Smart Team Builder: seed (24 студента + 6 демо-пользователей = 30, 2 проекта с ролями)
-- Запуск: psql "$DATABASE_URL" -f database/seed_team_builder.sql
-- Нужны: schema.sql, seed_demo.sql, migration_team_builder.sql (уже выполнены).
-- setseed делает «случайные» данные одинаковыми при каждом запуске.
BEGIN;
SELECT setseed(0.42);

DELETE FROM projects WHERE id IN (
  '00000000-0000-4000-8000-000000000801',
  '00000000-0000-4000-8000-000000000802',
  '00000000-0000-4000-8000-000000000803'
);
DELETE FROM users WHERE email LIKE 'student%@edumatch.demo';

-- Студенты: 4 направления по кругу (1 frontend, 2 backend, 3 design, 0 прочее)
CREATE TEMP TABLE tb_students ON COMMIT DROP AS
SELECT
  ('00000000-0000-4000-8000-' || lpad((700 + t.ord)::text, 12, '0'))::uuid AS id,
  t.ord::int AS n,
  t.name,
  (t.ord % 4)::int AS track
FROM unnest(ARRAY[
  'Айдос Беков', 'Дана Нурланова', 'Ерлан Сеитов', 'Камила Жумабаева',
  'Руслан Ахметов', 'Алия Касымова', 'Данияр Токтаров', 'Зарина Оспанова',
  'Максим Орлов', 'Виктория Ким', 'Нурсултан Алиев', 'Айгерим Сулейменова',
  'Илья Смирнов', 'Мадина Рахимова', 'Артём Волков', 'Томирис Есенова',
  'Санжар Мукашев', 'Полина Крылова', 'Бексултан Жаксыбеков', 'Ева Лебедева',
  'Алишер Курмангалиев', 'Диана Хасенова', 'Кирилл Попов', 'Асель Байжанова'
]) WITH ORDINALITY AS t(name, ord);

INSERT INTO users (id, full_name, email, password_hash, about, university, course, rating)
SELECT
  id, name,
  'student' || lpad(n::text, 2, '0') || '@edumatch.demo',
  crypt('Demo12345!', gen_salt('bf')),
  'Студент для демонстрации подбора команд.',
  (ARRAY['IT Step Academy', 'Astana IT University', 'KBTU', 'Satbayev University'])[1 + (n % 4)],
  1 + (n % 4),
  0
FROM tb_students;

-- Часы в неделю
INSERT INTO user_availability (user_id, hours_per_week)
SELECT id, (ARRAY[4, 6, 8, 10, 12, 15, 20])[1 + floor(random() * 7)::int]
FROM tb_students;

INSERT INTO user_availability (user_id, hours_per_week) VALUES
  ('00000000-0000-4000-8000-000000000101', 12),
  ('00000000-0000-4000-8000-000000000102', 10),
  ('00000000-0000-4000-8000-000000000103', 8),
  ('00000000-0000-4000-8000-000000000104', 6),
  ('00000000-0000-4000-8000-000000000105', 15),
  ('00000000-0000-4000-8000-000000000106', 10)
ON CONFLICT (user_id) DO UPDATE SET hours_per_week = EXCLUDED.hours_per_week;

-- Навыки по направлениям, уровень 1-5, ~35% подтверждены
CREATE TEMP TABLE tb_track_skills (track INT, skill_name TEXT) ON COMMIT DROP;
INSERT INTO tb_track_skills VALUES
  (1, 'React'), (1, 'TypeScript'), (1, 'Git'), (1, 'UI/UX'), (1, 'Vue'),
  (2, 'Node.js'), (2, 'Express'), (2, 'PostgreSQL'), (2, 'SQL'), (2, 'Redis'), (2, 'Docker'),
  (3, 'Figma'), (3, 'UI/UX'), (3, 'React'), (3, 'Git'),
  (0, 'Python'), (0, 'SQL'), (0, 'Testing'), (0, 'Project Management'), (0, 'Docker'),
  (0, 'Git'), (0, 'Cisco'), (0, 'Java'), (0, 'Kubernetes');

INSERT INTO user_skills (user_id, skill_id, level, level_num, evidence_type, verified)
SELECT
  p.user_id, p.skill_id,
  CASE WHEN p.lvl <= 2 THEN 'beginner' WHEN p.lvl = 3 THEN 'intermediate' ELSE 'advanced' END,
  p.lvl,
  CASE WHEN p.ver THEN (ARRAY['github', 'portfolio', 'certificate'])[1 + floor(random() * 3)::int] ELSE 'none' END,
  p.ver
FROM (
  SELECT st.id AS user_id, s.id AS skill_id,
         1 + floor(random() * 5)::int AS lvl,
         random() < 0.35 AS ver
  FROM tb_students st
  JOIN tb_track_skills ts ON ts.track = st.track
  JOIN skills s ON s.name = ts.skill_name
  WHERE random() < 0.8
) p;

-- Несколько подтверждённых навыков у демо-пользователей
UPDATE user_skills us
SET verified = TRUE, evidence_type = 'github'
FROM skills s
WHERE s.id = us.skill_id
  AND (us.user_id::text, s.name) IN (
    ('00000000-0000-4000-8000-000000000101', 'React'),
    ('00000000-0000-4000-8000-000000000102', 'Node.js'),
    ('00000000-0000-4000-8000-000000000103', 'Figma')
  );

-- У доказательства должна быть ссылка (так требует API навыков). Для демо — заглушки.
UPDATE user_skills
SET evidence_url = 'https://example.com/evidence/' || evidence_type
WHERE evidence_type <> 'none' AND evidence_url IS NULL;

-- Проекты: 801 «Сервис аренды» (3 роли), 802 «Smart Campus Assistant» (4 роли), 803 завершённый (для peer review)
INSERT INTO projects (id, creator_id, title, description, status, deadline) VALUES
  ('00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000101',
   'Сервис аренды', 'Платформа аренды квартир с безопасными сделками и отзывами.',
   'open', CURRENT_DATE + INTERVAL '30 days'),
  ('00000000-0000-4000-8000-000000000802', '00000000-0000-4000-8000-000000000102',
   'Smart Campus Assistant', 'Умный помощник студента: расписание, аудитории, дедлайны.',
   'open', CURRENT_DATE + INTERVAL '45 days'),
  ('00000000-0000-4000-8000-000000000803', (SELECT id FROM tb_students WHERE n = 1),
   'Legacy Team Project', 'Завершённый проект: источник peer review для демо надёжности.',
   'completed', CURRENT_DATE - INTERVAL '30 days');

INSERT INTO project_members (project_id, user_id, member_role) VALUES
  ('00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000101', 'creator'),
  ('00000000-0000-4000-8000-000000000802', '00000000-0000-4000-8000-000000000102', 'creator');

INSERT INTO project_members (project_id, user_id, member_role)
SELECT '00000000-0000-4000-8000-000000000803'::uuid, id, CASE WHEN n = 1 THEN 'creator' ELSE 'member' END
FROM tb_students WHERE n <= 8;

INSERT INTO project_chats (project_id) VALUES
  ('00000000-0000-4000-8000-000000000801'),
  ('00000000-0000-4000-8000-000000000802'),
  ('00000000-0000-4000-8000-000000000803');

INSERT INTO project_roles (id, project_id, title, hours_per_week) VALUES
  ('00000000-0000-4000-8000-000000000811', '00000000-0000-4000-8000-000000000801', 'Frontend', 10),
  ('00000000-0000-4000-8000-000000000812', '00000000-0000-4000-8000-000000000801', 'Backend', 10),
  ('00000000-0000-4000-8000-000000000813', '00000000-0000-4000-8000-000000000801', 'Дизайн', 8),
  ('00000000-0000-4000-8000-000000000821', '00000000-0000-4000-8000-000000000802', 'Frontend', 8),
  ('00000000-0000-4000-8000-000000000822', '00000000-0000-4000-8000-000000000802', 'Backend', 8),
  ('00000000-0000-4000-8000-000000000823', '00000000-0000-4000-8000-000000000802', 'QA', 6),
  ('00000000-0000-4000-8000-000000000824', '00000000-0000-4000-8000-000000000802', 'PM', 5);

INSERT INTO role_requirements (role_id, skill_id, min_level, weight)
SELECT v.role_id::uuid, s.id, v.min_level, v.weight
FROM (VALUES
  ('00000000-0000-4000-8000-000000000811', 'React', 4, 3),
  ('00000000-0000-4000-8000-000000000811', 'TypeScript', 3, 2),
  ('00000000-0000-4000-8000-000000000811', 'Git', 2, 1),

  ('00000000-0000-4000-8000-000000000812', 'Node.js', 4, 3),
  ('00000000-0000-4000-8000-000000000812', 'PostgreSQL', 3, 2),
  ('00000000-0000-4000-8000-000000000812', 'Express', 3, 1),

  ('00000000-0000-4000-8000-000000000813', 'Figma', 4, 3),
  ('00000000-0000-4000-8000-000000000813', 'UI/UX', 4, 3),

  ('00000000-0000-4000-8000-000000000821', 'React', 3, 3),
  ('00000000-0000-4000-8000-000000000821', 'UI/UX', 3, 1),

  ('00000000-0000-4000-8000-000000000822', 'Python', 3, 3),
  ('00000000-0000-4000-8000-000000000822', 'SQL', 3, 2),
  ('00000000-0000-4000-8000-000000000822', 'Docker', 2, 1),

  ('00000000-0000-4000-8000-000000000823', 'Testing', 3, 3),
  ('00000000-0000-4000-8000-000000000823', 'Git', 2, 1),

  ('00000000-0000-4000-8000-000000000824', 'Project Management', 3, 3)
) AS v(role_id, skill_name, min_level, weight)
JOIN skills s ON s.name = v.skill_name;

-- Peer review внутри завершённого проекта 803 (студенты 1-8 оценивают друг друга, 3-5 баллов)
INSERT INTO peer_reviews (project_id, author_id, target_id, contribution, deadlines, communication, quality)
SELECT '00000000-0000-4000-8000-000000000803'::uuid, a.id, t.id,
       3 + floor(random() * 3)::int, 3 + floor(random() * 3)::int,
       3 + floor(random() * 3)::int, 3 + floor(random() * 3)::int
FROM tb_students a
JOIN tb_students t ON a.id <> t.id
WHERE a.n <= 8 AND t.n <= 8;

COMMIT;
