import { type RequestHandler } from "express";

import {
  addProjectRole,
  getProjectMatching,
  getProjectRoles,
  removeProjectRole,
} from "../services/teamMatching.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";
import { type CreateProjectRoleBody } from "../validators/projectRole.validator.js";

export const getProjectRolesController: RequestHandler = async (req, res, next) => {
  try {
    const roles = await getProjectRoles(getRequiredParam(req, "id"));

    res.status(200).json({ roles });
  } catch (error) {
    next(error);
  }
};

export const createProjectRoleController: RequestHandler = async (req, res, next) => {
  try {
    const roles = await addProjectRole(
      getRequiredParam(req, "id"),
      getAuthUserId(req),
      req.body as CreateProjectRoleBody
    );

    res.status(201).json({ roles });
  } catch (error) {
    next(error);
  }
};

export const deleteProjectRoleController: RequestHandler = async (req, res, next) => {
  try {
    await removeProjectRole(
      getRequiredParam(req, "id"),
      getRequiredParam(req, "roleId"),
      getAuthUserId(req)
    );

    res.status(200).json({ message: "Role deleted" });
  } catch (error) {
    next(error);
  }
};

export const getProjectMatchingController: RequestHandler = async (req, res, next) => {
  try {
    const matching = await getProjectMatching(
      getRequiredParam(req, "id"),
      getAuthUserId(req)
    );

    res.status(200).json(matching);
  } catch (error) {
    next(error);
  }
};
