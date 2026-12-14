import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "../../app/AuthProvider";
import { getReviewState, submitReview } from "../../shared/api/team";
import type { ReviewState } from "../../shared/types/team";

const criteria = [
  { key: "contribution", label: "Вклад" },
  { key: "deadlines", label: "Сроки" },
  { key: "communication", label: "Коммуникация" },
  { key: "quality", label: "Качество" },
] as const;

type Scores = Record<(typeof criteria)[number]["key"], number>;

const defaultScores: Scores = { contribution: 4, deadlines: 4, communication: 4, quality: 4 };

// Peer review после завершения проекта: участник оценивает каждого из команды по 4 критериям.
// Правила (только своя команда, не себя, один раз) проверяет сервер.
export function PeerReviewSection({ projectId }: { projectId: string }) {
  const { accessToken } = useAuth();

  const [state, setState] = useState<ReviewState | null>(null);
  const [targetId, setTargetId] = useState("");
  const [scores, setScores] = useState<Scores>(defaultScores);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return;

    getReviewState(projectId, accessToken)
      .then(setState)
      .catch((error: unknown) =>
        setError(error instanceof Error ? error.message : "Не удалось загрузить оценки")
      );
  }, [accessToken, projectId]);

  if (!state || !state.canReview) return null;

  const notReviewed = state.teammates.filter((teammate) => !teammate.reviewed);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || !targetId) return;
    setError("");
    setMessage("");

    try {
      await submitReview(projectId, { targetId, ...scores, comment: comment || undefined }, accessToken);

      setState((prev) =>
        prev && {
          ...prev,
          teammates: prev.teammates.map((teammate) =>
            teammate.userId === targetId ? { ...teammate, reviewed: true } : teammate
          ),
        }
      );
      setMessage("Оценка сохранена. Навыки участника по его роли теперь подтверждены.");
      setTargetId("");
      setScores(defaultScores);
      setComment("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось сохранить оценку");
    }
  }

  return (
    <section className="profile-section-card">
      <h2>Оценка команды</h2>

      <ul>
        {state.teammates.map((teammate) => (
          <li key={teammate.userId}>
            {teammate.fullName}
            {teammate.roleTitle ? ` (${teammate.roleTitle})` : ""} —{" "}
            {teammate.reviewed ? "оценён ✓" : "ещё не оценён"}
          </li>
        ))}
      </ul>

      {error && <p className="form-error">{error}</p>}
      {message && <p>{message}</p>}

      {notReviewed.length > 0 ? (
        <form className="team-role-form" onSubmit={handleSubmit}>
          <div>
            <label>Кого оцениваете</label>
            <select value={targetId} onChange={(event) => setTargetId(event.target.value)} required>
              <option value="">Выберите участника...</option>
              {notReviewed.map((teammate) => (
                <option key={teammate.userId} value={teammate.userId}>
                  {teammate.fullName}
                </option>
              ))}
            </select>
          </div>

          {criteria.map((criterion) => (
            <div key={criterion.key}>
              <label>{criterion.label}</label>
              <select
                value={scores[criterion.key]}
                onChange={(event) =>
                  setScores((prev) => ({ ...prev, [criterion.key]: Number(event.target.value) }))
                }
              >
                {[1, 2, 3, 4, 5].map((score) => (
                  <option key={score} value={score}>
                    {score}
                  </option>
                ))}
              </select>
            </div>
          ))}

          <div>
            <label>Комментарий (необязательно)</label>
            <textarea value={comment} onChange={(event) => setComment(event.target.value)} />
          </div>

          <button type="submit">Сохранить оценку</button>
        </form>
      ) : (
        <p>Вы оценили всех участников команды.</p>
      )}
    </section>
  );
}
