-- Telegram-бот: привязка аккаунта и журнал уведомлений
-- Порядок: ... -> migration_invites_reviews.sql -> этот файл. Можно запускать повторно.
BEGIN;

-- 1. Привязка: chat_id из Telegram (один чат — один аккаунт) и флаг /on /off.
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_chat_id BIGINT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_notifications BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. Журнал уведомлений: что, кому, доставлено ли, сколько было попыток.
--    text и reply_markup сохраняются, чтобы можно было отправить повторно (retry).
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel VARCHAR(20) NOT NULL DEFAULT 'telegram',
  type VARCHAR(40) NOT NULL,
  text TEXT NOT NULL,
  reply_markup JSONB,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);

COMMIT;
