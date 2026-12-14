import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../app/AuthProvider";
import { getProjectById } from "../shared/api/projects";
import { getSkills } from "../shared/api/skills";
import {
  createProjectRole,
  deleteProjectRole,
  getProjectMatching,
  getProjectRoles,
} from "../shared/api/team";
import type { Project } from "../shared/types/project";
import { skillLevelLabels, type Skill } from "../shared/types/skill";
import type { MatchingResponse, ProjectRole } from "../shared/types/team";

type RequirementDraft = { skillId: string; minLevel: number; weight: number };

const weightLabels: Record<number, string> = {
  1: "обычный",
  2: "важный",
  3: "ключевой",
};

const emptyRequirement: RequirementDraft = { skillId: "", minLevel: 3, weight: 1 };

// Страница «Команда проекта»: роли с требованиями к навыкам и подбор кандидатов.
// Роли видят все; добавлять/удалять роли и запускать подбор могут
// создатель проекта и куратор (то же правило проверяет сервер).
export function ProjectTeamPage() {
  const { id: projectId } = useParams();
  const { accessToken, user } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [roles, setRoles] = useState<ProjectRole[]>([]);
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [matching, setMatching] = useState<MatchingResponse | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMatching, setIsMatching] = useState(false);

  const [title, setTitle] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState("10");
  const [requirements, setRequirements] = useState<RequirementDraft[]>([
    { ...emptyRequirement },
  ]);

  useEffect(() => {
    async function loadData() {
      if (!accessToken || !projectId) return;

      try {
        const [projectResponse, rolesResponse, skillsResponse] = await Promise.all([
          getProjectById(projectId, accessToken),
          getProjectRoles(projectId, accessToken),
          getSkills(accessToken),
        ]);

        setProject(projectResponse.project);
        setRoles(rolesResponse.roles);
        setAllSkills(skillsResponse.skills);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Не удалось загрузить проект");
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [accessToken, projectId]);

  const canManage = Boolean(
    user && project && (user.id === project.creator_id || user.role === "curator")
  );

  function updateRequirement(index: number, patch: Partial<RequirementDraft>) {
    setRequirements((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }

  async function handleAddRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || !projectId) return;
    setError("");

    const filled = requirements.filter((item) => item.skillId);

    if (filled.length === 0) {
      setError("Добавьте хотя бы один навык для роли");
      return;
    }

    try {
      const response = await createProjectRole(
        projectId,
        { title, hoursPerWeek: Number(hoursPerWeek), requirements: filled },
        accessToken
      );

      setRoles(response.roles);
      setMatching(null); // роли изменились — старый подбор устарел
      setTitle("");
      setRequirements([{ ...emptyRequirement }]);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось добавить роль");
    }
  }

  async function handleDeleteRole(role: ProjectRole) {
    if (!accessToken || !projectId) return;
    if (!window.confirm(`Удалить роль «${role.title}»?`)) return;
    setError("");

    try {
      await deleteProjectRole(projectId, role.id, accessToken);
      setRoles((prev) => prev.filter((item) => item.id !== role.id));
      setMatching(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось удалить роль");
    }
  }

  async function handleMatch() {
    if (!accessToken || !projectId) return;
    setError("");
    setIsMatching(true);

    try {
      setMatching(await getProjectMatching(projectId, accessToken));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось подобрать команду");
    } finally {
      setIsMatching(false);
    }
  }

  if (isLoading) {
    return <p>Загрузка...</p>;
  }

  if (!project) {
    return <p className="form-error">{error || "Проект не найден"}</p>;
  }

  return (
    <section>
      <Link to="/projects">← К проектам</Link>
      <h1>Команда проекта «{project.title}»</h1>

      {error && <p className="form-error">{error}</p>}

      <section className="profile-section-card">
        <h2>Роли ({roles.length})</h2>

        {roles.length === 0 && <p>Роли пока не заданы.</p>}

        <div className="cards-list">
          {roles.map((role) => (
            <article className="teammate-card" key={role.id}>
              <h3>{role.title}</h3>
              <p>{role.hoursPerWeek} ч/нед</p>

              <div className="skills-grid">
                {role.requirements.map((req) => (
                  <span className="skill-checkbox" key={req.skillId}>
                    {req.skillName} от {req.minLevel}/5 · {weightLabels[req.weight]}
                  </span>
                ))}
              </div>

              {canManage && (
                <button type="button" onClick={() => handleDeleteRole(role)}>
                  Удалить роль
                </button>
              )}
            </article>
          ))}
        </div>

        {canManage && (
          <form className="team-role-form" onSubmit={handleAddRole}>
            <h3>Новая роль</h3>

            <div>
              <label>Название</label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Например, Frontend"
                required
              />
            </div>

            <div>
              <label>Часов в неделю</label>
              <input
                type="number"
                min="1"
                max="60"
                value={hoursPerWeek}
                onChange={(event) => setHoursPerWeek(event.target.value)}
                required
              />
            </div>

            <label>Требуемые навыки</label>

            {requirements.map((req, index) => (
              <div className="team-requirement-row" key={index}>
                <select
                  value={req.skillId}
                  onChange={(event) => updateRequirement(index, { skillId: event.target.value })}
                >
                  <option value="">Навык...</option>
                  {allSkills.map((skill) => (
                    <option key={skill.id} value={skill.id}>
                      {skill.name}
                    </option>
                  ))}
                </select>

                <select
                  value={req.minLevel}
                  onChange={(event) =>
                    updateRequirement(index, { minLevel: Number(event.target.value) })
                  }
                >
                  {[1, 2, 3, 4, 5].map((level) => (
                    <option key={level} value={level}>
                      от {level} ({skillLevelLabels[level]})
                    </option>
                  ))}
                </select>

                <select
                  value={req.weight}
                  onChange={(event) =>
                    updateRequirement(index, { weight: Number(event.target.value) })
                  }
                >
                  {[1, 2, 3].map((weight) => (
                    <option key={weight} value={weight}>
                      вес {weight} ({weightLabels[weight]})
                    </option>
                  ))}
                </select>

                {requirements.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setRequirements((prev) => prev.filter((_, i) => i !== index))
                    }
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={() => setRequirements((prev) => [...prev, { ...emptyRequirement }])}
            >
              + Навык
            </button>

            <button type="submit">Добавить роль</button>
          </form>
        )}
      </section>

      {canManage && (
        <section className="profile-section-card">
          <h2>Подбор команды</h2>
          <p>
            score = 0.6·навыки + 0.2·время + 0.2·надёжность. Неподтверждённый навык
            считается с коэффициентом 0.6. Кандидаты со score ниже 40% и занятые в двух
            активных проектах не показываются.
          </p>

          <button type="button" onClick={handleMatch} disabled={isMatching || roles.length === 0}>
            {isMatching ? "Подбираем..." : "Подобрать команду"}
          </button>

          {matching && (
            <>
              <h3>Варианты команды</h3>

              {matching.teams.ok ? (
                <div className="cards-list">
                  {matching.teams.teams.map((team, index) => (
                    <article className="teammate-card" key={index}>
                      <h3>
                        Вариант {index + 1}: {team.teamScore}%
                      </h3>
                      {team.members.map((member) => (
                        <p key={member.roleId}>
                          {member.roleTitle}:{" "}
                          <Link to={`/users/${member.userId}`}>{member.fullName}</Link> (
                          {member.score}%)
                        </p>
                      ))}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="form-error">{matching.teams.message}</p>
              )}

              <h3>Кандидаты по ролям</h3>

              {matching.roles.map((role) => (
                <article className="teammate-card" key={role.roleId}>
                  <h3>
                    {role.roleTitle} ({role.hoursPerWeek} ч/нед)
                  </h3>

                  {role.candidates.length === 0 ? (
                    <p className="form-error">Подходящих кандидатов нет — роль не закрыта.</p>
                  ) : (
                    role.candidates.map((candidate) => (
                      <div className="team-candidate" key={candidate.userId}>
                        <strong>{candidate.score}%</strong>{" "}
                        <Link to={`/users/${candidate.userId}`}>{candidate.fullName}</Link>
                        <ul>
                          {candidate.reasons.map((reason) => (
                            <li key={reason}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    ))
                  )}
                </article>
              ))}
            </>
          )}
        </section>
      )}
    </section>
  );
}
