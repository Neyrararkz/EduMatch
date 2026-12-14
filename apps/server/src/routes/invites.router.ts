import express from "express";

import {
  getMyInvitesController,
  respondInviteController,
} from "../controllers/invites.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { respondInviteSchema } from "../validators/invite.validator.js";

// Приглашения с точки зрения приглашённого: «мои приглашения» и ответ на них.
// Создание приглашений — в projects.router (/projects/:id/roles/:roleId/invites).
export const invitesRouter: express.Router = express.Router();

invitesRouter.use(authMiddleware);

invitesRouter.get("/my", getMyInvitesController);
invitesRouter.patch("/:inviteId", validate(respondInviteSchema), respondInviteController);
