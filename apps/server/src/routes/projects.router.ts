import express from "express";

import {
  createProjectController,
  deleteProjectController,
  getMyProjectsController,
  getProjectByIdController,
  getProjectsController,
  updateProjectController,
} from "../controllers/projects.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createProjectSchema,
  projectIdParamsSchema,
  updateProjectSchema,
} from "../validators/project.validator.js";
import { createProjectApplicationController } from "../controllers/applications.controller.js";
import { createApplicationSchema } from "../validators/application.validator.js";
import { getProjectMessagesController } from "../controllers/chat.controller.js";
import {
  createProjectRoleController,
  deleteProjectRoleController,
  getProjectMatchingController,
  getProjectRolesController,
} from "../controllers/teamMatching.controller.js";
import {
  createInviteController,
  createReviewController,
  getProjectInvitesController,
  getReviewStateController,
} from "../controllers/invites.controller.js";
import { createInviteSchema, createReviewSchema } from "../validators/invite.validator.js";
import {
  createProjectRoleSchema,
  projectRoleParamsSchema,
} from "../validators/projectRole.validator.js";

export const projectsRouter: express.Router = express.Router();

projectsRouter.use(authMiddleware);

projectsRouter.post(
  "/",
  requireRole("author", "curator"),
  validate(createProjectSchema),
  createProjectController
);
projectsRouter.get("/", getProjectsController);
projectsRouter.get("/my", getMyProjectsController);

// Роли проекта и подбор команды (права «создатель или куратор» проверяет сервис)
projectsRouter.get("/:id/roles", validate(projectIdParamsSchema), getProjectRolesController);
projectsRouter.post("/:id/roles", validate(createProjectRoleSchema), createProjectRoleController);
projectsRouter.delete(
  "/:id/roles/:roleId",
  validate(projectRoleParamsSchema),
  deleteProjectRoleController
);
projectsRouter.get(
  "/:id/matching",
  validate(projectIdParamsSchema),
  getProjectMatchingController
);

// Приглашения на роль (создаёт создатель проекта/куратор) и peer review (участники)
projectsRouter.post(
  "/:id/roles/:roleId/invites",
  validate(createInviteSchema),
  createInviteController
);
projectsRouter.get("/:id/invites", validate(projectIdParamsSchema), getProjectInvitesController);
projectsRouter.get("/:id/reviews", validate(projectIdParamsSchema), getReviewStateController);
projectsRouter.post("/:id/reviews", validate(createReviewSchema), createReviewController);

projectsRouter.post(
  "/:id/applications",
  validate(createApplicationSchema),
  createProjectApplicationController
);

projectsRouter.get(
  "/:id/messages",
  validate(projectIdParamsSchema),
  getProjectMessagesController
);

projectsRouter.get(
  "/:id",
  validate(projectIdParamsSchema),
  getProjectByIdController
);

projectsRouter.patch("/:id", validate(updateProjectSchema), updateProjectController);

projectsRouter.delete(
  "/:id",
  validate(projectIdParamsSchema),
  deleteProjectController
);