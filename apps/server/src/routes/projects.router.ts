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