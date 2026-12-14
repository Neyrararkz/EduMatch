import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../app/AuthProvider";
import { requestNotificationsRefresh } from "../../shared/api/notifications";
import { getMyInvites, respondToInvite } from "../../shared/api/team";
import { inviteStatusLabels, type Invite } from "../../shared/types/team";

// «Приглашения в команды» на странице «Заявки»: пользователь принимает или отклоняет.
export function InvitesSection() {
  const { accessToken } = useAuth();

  const [invites, setInvites] = useState<Invite[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return;

    getMyInvites(accessToken)
      .then((response) => setInvites(response.invites))
      .catch((error: unknown) =>
        setError(error instanceof Error ? error.message : "Не удалось загрузить приглашения")
      );
  }, [accessToken]);

  async function handleRespond(invite: Invite, action: "accept" | "reject") {
    if (!accessToken) return;
    setError("");

    try {
      const response = await respondToInvite(invite.id, action, accessToken);

      setInvites((prev) => prev.map((item) => (item.id === invite.id ? response.invite : item)));
      requestNotificationsRefresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось ответить на приглашение");
    }
  }

  return (
    <section>
      <h2>Приглашения в команды</h2>

      {error && <p className="form-error">{error}</p>}

      {invites.length === 0 ? (
        <p>Приглашений пока нет.</p>
      ) : (
        <div className="cards-list">
          {invites.map((invite) => (
            <article className="teammate-card" key={invite.id}>
              <h3>
                <Link to={`/projects/${invite.project_id}/team`}>{invite.project_title}</Link>
              </h3>
              <p>Роль: {invite.role_title}</p>
              <p>Статус: {inviteStatusLabels[invite.status]}</p>

              {invite.status === "pending" && (
                <div className="modal-actions">
                  <button type="button" onClick={() => handleRespond(invite, "accept")}>
                    Принять
                  </button>
                  <button type="button" onClick={() => handleRespond(invite, "reject")}>
                    Отклонить
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
