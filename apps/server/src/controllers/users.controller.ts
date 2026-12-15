import { type RequestHandler } from "express";

import {
  changeUserRole,
  deleteCurrentUser,
  getUserById,
  getUsers,
  updateCurrentUser,
} from "../services/users.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";
import { type UpdateUserRoleBody } from "../validators/user.validator.js";

// Маршрут защищён authMiddleware + requireRole("curator"), id проверен Zod-схемой.
export const updateUserRoleController: RequestHandler = async (req, res, next) => {
  try {
    const { role } = req.body as UpdateUserRoleBody;

    const user = await changeUserRole(getAuthUserId(req), getRequiredParam(req, "id"), role);

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const getUsersController: RequestHandler = async (_req, res, next) => {
  try {
    const users = await getUsers();

    res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
};

export const getMeController: RequestHandler = async (req, res, next) => {
  try {
    const user = await getUserById(getAuthUserId(req));

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const getUserByIdController: RequestHandler = async (req, res, next) => {
  try {
    const user = await getUserById(getRequiredParam(req, "id"));

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const updateMeController: RequestHandler = async (req, res, next) => {
  try {
    const user = await updateCurrentUser(getAuthUserId(req), req.body);

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const deleteMeController: RequestHandler = async (req, res, next) => {
  try {
    await deleteCurrentUser(getAuthUserId(req));

    res.status(200).json({
      message: "User deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
