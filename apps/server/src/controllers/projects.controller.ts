import { type RequestHandler } from "express";

import {
  createProjectForUser,
  deleteProjectForUser,
  getMyProjects,
  getProject,
  getProjects,
  updateProjectForUser,
} from "../services/projects.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";

export const getProjectsController: RequestHandler = async (_req, res, next) => {
  try {
    const projects = await getProjects();

    res.status(200).json({ projects });
  } catch (error) {
    next(error);
  }
};

export const getMyProjectsController: RequestHandler = async (req, res, next) => {
  try {
    const projects = await getMyProjects(getAuthUserId(req));

    res.status(200).json({ projects });
  } catch (error) {
    next(error);
  }
};

export const getProjectByIdController: RequestHandler = async (req, res, next) => {
  try {
    const project = await getProject(getRequiredParam(req, "id"));

    res.status(200).json({ project });
  } catch (error) {
    next(error);
  }
};

export const createProjectController: RequestHandler = async (req, res, next) => {
  try {
    const project = await createProjectForUser(getAuthUserId(req), req.body);

    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
};

export const updateProjectController: RequestHandler = async (req, res, next) => {
  try {
    const project = await updateProjectForUser(
      getRequiredParam(req, "id"),
      getAuthUserId(req),
      req.body
    );

    res.status(200).json({ project });
  } catch (error) {
    next(error);
  }
};

export const deleteProjectController: RequestHandler = async (req, res, next) => {
  try {
    await deleteProjectForUser(getRequiredParam(req, "id"), getAuthUserId(req));

    res.status(200).json({
      message: "Project deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
