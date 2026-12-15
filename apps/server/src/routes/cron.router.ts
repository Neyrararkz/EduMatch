import express from "express";

import { runRemindersController } from "../controllers/cron.controller.js";

export const cronRouter: express.Router = express.Router();

cronRouter.post("/reminders", runRemindersController);
