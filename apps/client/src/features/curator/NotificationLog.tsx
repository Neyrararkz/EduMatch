import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "../../app/AuthProvider";
import {
  getNotificationLog,
  retryNotification,
  type NotificationLogFilters,
} from "../../shared/api/notifications";
import {
  deliveryStatusLabels,
  notificationTypeLabels,
  type DeliveryStatus,
  type NotificationLogItem,
} from "../../shared/types/notification";

const emptyFilters: NotificationLogFilters = { status: "", type: "", search: "" };

// Текст уведомления хранится в HTML-разметке Telegram (<b>, &amp;). В журнале показываем простым текстом.
function toPlainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString("ru-RU");
}

// Журнал Telegram-уведомлений для куратора: кому, что, доставлено ли, и кнопка повтора.
export function NotificationLog() {
  const { accessToken } = useAuth();

  const [form, setForm] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters); // применённые фильтры
  const [reloadKey, setReloadKey] = useState(0);
  const [items, setItems] = useState<NotificationLogItem[]>([]);
  const [error, setError] = useState("");
  const [retryingId, setRetryingId] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    getNotificationLog(filters, accessToken)
      .then((response) => setItems(response.items))
      .catch((error: unknown) =>
        setError(error instanceof Error ? error.message : "Не удалось загрузить журнал")
      );
  }, [accessToken, filters, reloadKey]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setFilters(form);
  }

  async function handleRetry(item: NotificationLogItem) {
    if (!accessToken) return;
    setError("");
    setRetryingId(item.id);

    try {
      await retryNotification(item.id, accessToken);
      setReloadKey((key) => key + 1); // перечитываем журнал с новым статусом
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось отправить повторно");
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <section className="projects-section">
      <h2>Журнал уведомлений ({items.length})</h2>

      <form className="page-controls" onSubmit={handleSubmit}>
        <input
          placeholder="Получатель: имя или email"
          value={form.search}
          onChange={(event) => setForm({ ...form, search: event.target.value })}
        />

        <select
          value={form.status}
          onChange={(event) => setForm({ ...form, status: event.target.value })}
        >
          <option value="">Все статусы</option>
          {(Object.keys(deliveryStatusLabels) as DeliveryStatus[]).map((status) => (
            <option key={status} value={status}>
              {deliveryStatusLabels[status]}
            </option>
          ))}
        </select>

        <select
          value={form.type}
          onChange={(event) => setForm({ ...form, type: event.target.value })}
        >
          <option value="">Все типы</option>
          {Object.entries(notificationTypeLabels).map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>

        <button type="submit">Показать</button>
      </form>

      {error && <p className="form-error">{error}</p>}

      {items.length === 0 ? (
        <p>Записей нет.</p>
      ) : (
        <div className="cards-list">
          {items.map((item) => (
            <article className="teammate-card" key={item.id}>
              <h3>{notificationTypeLabels[item.type] ?? item.type}</h3>
              <p>
                Кому: {item.user_full_name} ({item.user_email})
              </p>
              <p className="notification-log-text">{toPlainText(item.text)}</p>
              <p>
                Статус: <b>{deliveryStatusLabels[item.status]}</b>, попыток: {item.attempts}
              </p>
              {item.last_error && <p className="form-error">Причина: {item.last_error}</p>}
              <p>Создано: {formatDate(item.created_at)}</p>
              {item.sent_at && <p>Доставлено: {formatDate(item.sent_at)}</p>}

              {item.status !== "sent" && (
                <button
                  type="button"
                  disabled={retryingId === item.id}
                  onClick={() => handleRetry(item)}
                >
                  {retryingId === item.id ? "Отправка..." : "Отправить повторно"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
