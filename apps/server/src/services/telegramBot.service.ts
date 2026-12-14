import { randomBytes } from "node:crypto";

import { env } from "../config/env.js";
import { redisClient } from "../config/redis.js";
import {
  findTelegramUserById,
  findUserByChatId,
  linkTelegramChat,
  setTelegramNotifications,
  unlinkTelegramChat,
  type TelegramUser,
} from "../repositories/telegram.repository.js";
import {
  getBotUsername,
  isTelegramEnabled,
  sendMessage,
  telegramRequest,
} from "../telegram/telegram.api.js";
import {
  escapeHtml,
  inviteKeyboard,
  parseCommand,
  parseInviteCallback,
} from "../telegram/telegram.parse.js";
import { AppError } from "../utils/app-error.js";
import { getMyInvites, respondToInvite } from "./invites.service.js";
import { getMyProjects } from "./projects.service.js";
import { inviteMessageText, siteUrl } from "./telegramNotify.service.js";

const LINK_TTL_SECONDS = 10 * 60;
const linkKey = (code: string) => `tg_link:${code}`;

const COMMANDS = [
  { command: "projects", description: "мои проекты" },
  { command: "invites", description: "приглашения, ждущие ответа" },
  { command: "on", description: "включить уведомления" },
  { command: "off", description: "выключить уведомления" },
];

const HELP_TEXT = [
  "Команды:",
  "/projects — мои проекты",
  "/invites — приглашения, ждущие ответа",
  "/on — включить уведомления",
  "/off — выключить уведомления",
].join("\n");

const statusLabels: Record<string, string> = {
  open: "открыт",
  in_progress: "в работе",
  completed: "завершён",
  closed: "закрыт",
};

// Минимальные типы входящего обновления — только поля, которые читает бот.
type TelegramUpdate = {
  message?: { chat: { id: number }; text?: string };
  callback_query?: {
    id: string;
    data?: string;
    message?: { chat: { id: number }; message_id: number; text?: string };
  };
};

// --- Привязка аккаунта ---

// Одноразовая ссылка: случайный код лежит в Redis 10 минут и удаляется при первом использовании.
export async function createTelegramLink(userId: string): Promise<{ url: string; expiresIn: number }> {
  if (!isTelegramEnabled()) {
    throw new AppError(503, "Telegram-бот не настроен на сервере");
  }

  const code = randomBytes(16).toString("hex");
  await redisClient.set(linkKey(code), userId, { EX: LINK_TTL_SECONDS });

  return {
    url: `https://t.me/${await getBotUsername()}?start=${code}`,
    expiresIn: LINK_TTL_SECONDS,
  };
}

export async function unlinkTelegram(userId: string): Promise<void> {
  await unlinkTelegramChat(userId);
}

// --- Обработка входящих обновлений (webhook) ---

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  if (update.message) {
    await handleMessage(String(update.message.chat.id), update.message.text);
  } else if (update.callback_query) {
    await handleCallback(update.callback_query);
  }
}

async function reply(chatId: string, text: string) {
  await sendMessage(chatId, text);
}

async function handleMessage(chatId: string, text: string | undefined): Promise<void> {
  const parsed = parseCommand(text);

  if (parsed?.command === "start") {
    await handleStart(chatId, parsed.arg);
    return;
  }

  const user = await findUserByChatId(chatId);

  if (!user) {
    await reply(
      chatId,
      "Аккаунт не привязан. Откройте свой профиль на сайте EduMatch и нажмите «Подключить Telegram»."
    );
    return;
  }

  switch (parsed?.command) {
    case "projects":
      await sendProjects(chatId, user);
      break;
    case "invites":
      await sendPendingInvites(chatId, user);
      break;
    case "on":
      await setTelegramNotifications(user.id, true);
      await reply(chatId, "🔔 Уведомления включены.");
      break;
    case "off":
      await setTelegramNotifications(user.id, false);
      await reply(chatId, "🔕 Уведомления выключены. Включить снова: /on");
      break;
    default:
      await reply(chatId, HELP_TEXT);
  }
}

async function handleStart(chatId: string, code: string): Promise<void> {
  if (!code) {
    const user = await findUserByChatId(chatId);
    await reply(
      chatId,
      user
        ? `Привет, ${escapeHtml(user.full_name)}! Аккаунт уже привязан.\n\n${HELP_TEXT}`
        : "Привет! Чтобы получать приглашения в команды, откройте свой профиль на сайте EduMatch и нажмите «Подключить Telegram»."
    );
    return;
  }

  // GETDEL: прочитать и сразу удалить — ссылкой нельзя воспользоваться второй раз.
  const userId = await redisClient.getDel(linkKey(code));

  if (!userId) {
    await reply(chatId, "Ссылка устарела или уже использована. Получите новую в профиле на сайте.");
    return;
  }

  await linkTelegramChat(userId, chatId);
  const user = await findTelegramUserById(userId);

  await reply(
    chatId,
    `✅ Аккаунт <b>${escapeHtml(user?.full_name ?? "")}</b> привязан. Уведомления включены.\n\n${HELP_TEXT}`
  );
}

async function sendProjects(chatId: string, user: TelegramUser): Promise<void> {
  const projects = await getMyProjects(user.id);

  if (projects.length === 0) {
    await reply(chatId, "У вас пока нет проектов.");
    return;
  }

  const lines = projects.map((project) => {
    const member = project.members.find((item) => item.id === user.id);
    const role =
      project.creator_id === user.id ? "автор" : (member?.role_title ?? "участник");

    return `• <b>${escapeHtml(project.title)}</b> — ${statusLabels[project.status] ?? project.status}, ${escapeHtml(role)}`;
  });

  await reply(chatId, `Ваши проекты:\n${lines.join("\n")}`);
}

async function sendPendingInvites(chatId: string, user: TelegramUser): Promise<void> {
  const pending = (await getMyInvites(user.id)).filter((invite) => invite.status === "pending");

  if (pending.length === 0) {
    await reply(chatId, "Приглашений, ждущих ответа, нет.");
    return;
  }

  for (const invite of pending) {
    await sendMessage(
      chatId,
      inviteMessageText(invite),
      inviteKeyboard(invite.id, siteUrl("/applications"))
    );
  }
}

// Нажатие «Принять» / «Отклонить»: тот же respondToInvite, что и на сайте,
// поэтому все правила (только адресат, только pending, роль не занята) одни и те же.
async function handleCallback(
  callback: NonNullable<TelegramUpdate["callback_query"]>
): Promise<void> {
  const parsed = parseInviteCallback(callback.data);
  const chatId = callback.message ? String(callback.message.chat.id) : null;
  const user = chatId ? await findUserByChatId(chatId) : null;

  if (!parsed || !user || !callback.message) {
    await telegramRequest("answerCallbackQuery", {
      callback_query_id: callback.id,
      text: "Не удалось обработать кнопку",
    });
    return;
  }

  try {
    await respondToInvite(parsed.inviteId, user.id, parsed.action);

    await telegramRequest("answerCallbackQuery", { callback_query_id: callback.id, text: "Готово" });
    // Убираем кнопки и дописываем итог, чтобы нельзя было нажать второй раз.
    await telegramRequest("editMessageText", {
      chat_id: chatId,
      message_id: callback.message.message_id,
      text: `${callback.message.text ?? ""}\n\n${parsed.action === "accept" ? "✅ Вы приняли приглашение" : "❌ Вы отклонили приглашение"}`,
    });
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Ошибка, попробуйте на сайте";

    await telegramRequest("answerCallbackQuery", {
      callback_query_id: callback.id,
      text: message,
      show_alert: true,
    });
  }
}

// --- Настройка бота при запуске сервера ---

export async function setupTelegramBot(): Promise<void> {
  if (!isTelegramEnabled()) {
    console.log("[telegram] TELEGRAM_BOT_TOKEN не задан — бот выключен");
    return;
  }

  await telegramRequest("setMyCommands", { commands: COMMANDS });
  await telegramRequest("setMyDescription", {
    description:
      "Приглашения в команды EduMatch: принимайте и отклоняйте прямо здесь, получайте напоминания о дедлайнах.",
  });

  if (!env.PUBLIC_SERVER_URL || !env.TELEGRAM_WEBHOOK_SECRET) {
    console.log("[telegram] Нет PUBLIC_SERVER_URL или TELEGRAM_WEBHOOK_SECRET — webhook не установлен");
    return;
  }

  // Webhook, а не long polling: бесплатный Render засыпает, а входящий запрос от Telegram его будит.
  await telegramRequest("setWebhook", {
    url: `${env.PUBLIC_SERVER_URL.replace(/\/$/, "")}/api/telegram/webhook`,
    secret_token: env.TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ["message", "callback_query"],
  });

  console.log(`[telegram] Бот @${await getBotUsername()} готов, webhook установлен`);
}
