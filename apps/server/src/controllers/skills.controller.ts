import { type RequestHandler } from "express";

import {
  getSkills,
  getSkillsByUserId,
  updateSkillsForUser,
} from "../services/skills.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";

export const getSkillsController: RequestHandler = async (_req, res, next) => {
  try {
    const skills = await getSkills();

    res.status(200).json({ skills });
  } catch (error) {
    next(error);
  }
};

export const getMySkillsController: RequestHandler = async (req, res, next) => {
  try {
    const skills = await getSkillsByUserId(getAuthUserId(req));

    res.status(200).json({ skills });
  } catch (error) {
    next(error);
  }
};

export const updateMySkillsController: RequestHandler = async (req, res, next) => {
  try {
    const skills = await updateSkillsForUser(getAuthUserId(req), req.body);

    res.status(200).json({ skills });
  } catch (error) {
    next(error);
  }
};

export const getUserSkillsController: RequestHandler = async (req, res, next) => {
  try {
    const skills = await getSkillsByUserId(getRequiredParam(req, "id"));

    res.status(200).json({ skills });
  } catch (error) {
    next(error);
  }
};
