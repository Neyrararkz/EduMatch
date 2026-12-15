import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

function numberOptional(name: string, fallback: number): number {
  const rawValue = process.env[name];

  if (!rawValue) {
    return fallback;
  }

  const parsedValue = Number(rawValue);

  if (Number.isNaN(parsedValue)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }

  return parsedValue;
}

export const env = {
  NODE_ENV: optional("NODE_ENV", "development"),
  PORT: numberOptional("PORT", 3000),

  DATABASE_URL: required("DATABASE_URL"),
  REDIS_URL: required("REDIS_URL"),

  JWT_ACCESS_SECRET: required("JWT_ACCESS_SECRET"),
  JWT_REFRESH_SECRET: required("JWT_REFRESH_SECRET"),
  JWT_ACCESS_EXPIRES_IN: optional("JWT_ACCESS_EXPIRES_IN", "15m"),
  JWT_REFRESH_EXPIRES_IN: optional("JWT_REFRESH_EXPIRES_IN", "7d"),

  CLIENT_URL: optional("CLIENT_URL", "http://localhost:5173"),

  // Telegram-бот. Без токена бот просто выключен, остальной сервер работает.
  TELEGRAM_BOT_TOKEN: optional("TELEGRAM_BOT_TOKEN", ""),
  // Секрет, который Telegram присылает в заголовке webhook-запроса (защита от подделки).
  TELEGRAM_WEBHOOK_SECRET: optional("TELEGRAM_WEBHOOK_SECRET", ""),
  // Публичный адрес сервера для webhook. На Render переменная RENDER_EXTERNAL_URL есть всегда.
  PUBLIC_SERVER_URL: optional("PUBLIC_SERVER_URL", process.env.RENDER_EXTERNAL_URL ?? ""),

  // Секрет для внешнего планировщика (cron-job.org), который вызывает /api/cron/reminders.
  CRON_SECRET: optional("CRON_SECRET", ""),
} as const;