import { useState } from "react";

import { useAuth } from "../../app/AuthProvider";
import { apiRequest } from "../../shared/api/client";
import type { User } from "../../shared/types/auth";

type Props = {
  user: User;
  onUnlinked: () => void;
};

// Блок «Telegram» в своём профиле: получить одноразовую ссылку на бота или отвязать.
export function TelegramConnect({ user, onUnlinked }: Props) {
  const { accessToken } = useAuth();

  const [linkUrl, setLinkUrl] = useState("");
  const [error, setError] = useState("");

  async function handleConnect() {
    if (!accessToken) return;
    setError("");

    try {
      const response = await apiRequest<{ url: string }>("/telegram/link", {
        method: "POST",
        token: accessToken,
      });
      setLinkUrl(response.url);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось получить ссылку");
    }
  }

  async function handleUnlink() {
    if (!accessToken) return;
    setError("");

    try {
      await apiRequest("/telegram/link", { method: "DELETE", token: accessToken });
      onUnlinked();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось отвязать Telegram");
    }
  }

  return (
    <div>
      <h3>Telegram</h3>

      {user.telegram_linked ? (
        <>
          <p>
            Подключён ✓ · уведомления {user.telegram_notifications ? "включены" : "выключены"}
            {" "}(в боте: /on, /off)
          </p>
          <button type="button" onClick={handleUnlink}>
            Отвязать Telegram
          </button>
        </>
      ) : linkUrl ? (
        <>
          <a className="button-link" href={linkUrl} target="_blank" rel="noreferrer">
            Открыть бота в Telegram
          </a>
          <p>
            В боте нажмите «Старт». Ссылка одноразовая и действует 10 минут. После привязки
            обновите страницу.
          </p>
        </>
      ) : (
        <>
          <p>Приглашения в команды будут приходить в бот с кнопками «Принять» и «Отклонить».</p>
          <button type="button" onClick={handleConnect}>
            Подключить Telegram
          </button>
        </>
      )}

      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
