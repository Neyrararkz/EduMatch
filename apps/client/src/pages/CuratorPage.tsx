import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "../app/AuthProvider";
import { NotificationLog } from "../features/curator/NotificationLog";
import { deleteProject, getProjects } from "../shared/api/projects";
import { getUsers, updateUserRole } from "../shared/api/users";
import { roleLabels, type User, type UserRole } from "../shared/types/auth";
import { projectStatusLabels, type Project } from "../shared/types/project";
import { UserAvatar } from "../shared/ui/UserAvatar";

const allRoles = Object.keys(roleLabels) as UserRole[];

// Разделы панели: показываем один, чтобы не листать до журнала через все карточки.
type CuratorTab = "users" | "projects" | "log";

const tabs: { id: CuratorTab; label: string }[] = [
  { id: "users", label: "Пользователи" },
  { id: "projects", label: "Проекты" },
  { id: "log", label: "Журнал уведомлений" },
];

// Страница куратора: управление ролями пользователей и модерация проектов.
// Доступ проверяется и здесь (чтобы не показывать страницу), и на сервере
// (requireRole("curator")) — проверка на клиенте сама по себе ничего не защищает.
export function CuratorPage() {
  const { accessToken, user: currentUser } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<CuratorTab>("users");

  useEffect(() => {
    async function loadData() {
      if (!accessToken) return;

      try {
        const [usersResponse, projectsResponse] = await Promise.all([
          getUsers(accessToken),
          getProjects(accessToken),
        ]);

        setUsers(usersResponse.users);
        setProjects(projectsResponse.projects);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Не удалось загрузить данные",
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [accessToken]);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.toLowerCase().trim();

    return users.filter((user) => {
      const matchesSearch =
        user.full_name.toLowerCase().includes(normalizedSearch) ||
        user.email.toLowerCase().includes(normalizedSearch);

      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const userNames = useMemo(
    () => new Map(users.map((user) => [user.id, user.full_name])),
    [users],
  );

  if (currentUser?.role !== "curator") {
    return <Navigate to="/projects" replace />;
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    if (!accessToken) return;
    setError("");

    try {
      const response = await updateUserRole(userId, role, accessToken);

      setUsers((prev) =>
        prev.map((user) => (user.id === userId ? response.user : user)),
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Не удалось изменить роль",
      );
    }
  }

  async function handleDeleteProject(project: Project) {
    if (!accessToken) return;
    if (!window.confirm(`Удалить проект «${project.title}»?`)) return;
    setError("");

    try {
      await deleteProject(project.id, accessToken);
      setProjects((prev) => prev.filter((item) => item.id !== project.id));
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Не удалось удалить проект",
      );
    }
  }

  if (isLoading) {
    return <p>Загрузка...</p>;
  }

  return (
    <section>
      <h1>Панель куратора</h1>

      <div className="curator-tabs" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "active" : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}

      {activeTab === "users" && (
        <section className="projects-section">
          <h2>Пользователи ({filteredUsers.length})</h2>

          <div className="page-controls">
            <input
              placeholder="Поиск по имени или email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as "all" | UserRole)
              }
            >
              <option value="all">Все роли</option>
              {allRoles.map((role) => (
                <option key={role} value={role}>
                  {roleLabels[role]}
                </option>
              ))}
            </select>
          </div>

          <div className="cards-list">
            {filteredUsers.map((user) => (
              <article className="teammate-card" key={user.id}>
                <div className="teammate-header">
                  <UserAvatar
                    src={user.avatar_url}
                    name={user.full_name}
                    size="md"
                  />

                  <div>
                    <h2>{user.full_name}</h2>
                    <p>{user.email}</p>
                  </div>
                </div>

                <select
                  value={user.role}
                  disabled={user.id === currentUser.id}
                  title={
                    user.id === currentUser.id
                      ? "Свою роль менять нельзя"
                      : undefined
                  }
                  onChange={(event) =>
                    handleRoleChange(user.id, event.target.value as UserRole)
                  }
                >
                  {allRoles.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === "projects" && (
        <section className="projects-section">
          <h2>Проекты ({projects.length})</h2>

          <div className="cards-list">
            {projects.map((project) => (
              <article className="project-card" key={project.id}>
                <h2>{project.title}</h2>
                <p>Автор: {userNames.get(project.creator_id) ?? "—"}</p>
                <p>Статус: {projectStatusLabels[project.status] ?? project.status}</p>

                <button
                  type="button"
                  onClick={() => handleDeleteProject(project)}
                >
                  Удалить
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === "log" && <NotificationLog />}
    </section>
  );
}
