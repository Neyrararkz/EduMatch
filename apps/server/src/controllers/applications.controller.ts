import { type RequestHandler } from "express";

import {
  acceptProjectApplication,
  getIncomingProjectApplications,
  getMyProjectApplications,
  rejectProjectApplication,
  submitProjectApplication,
} from "../services/applications.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";

export const createProjectApplicationController: RequestHandler = async (req, res, next) => {
  try {
    const application = await submitProjectApplication(
      getRequiredParam(req, "id"),
      getAuthUserId(req),
      req.body
    );

    res.status(201).json({ application });
  } catch (error) {
    next(error);
  }
};

export const getMyApplicationsController: RequestHandler = async (req, res, next) => {
  try {
    const applications = await getMyProjectApplications(getAuthUserId(req));

    res.status(200).json({ applications });
  } catch (error) {
    next(error);
  }
};

export const getIncomingApplicationsController: RequestHandler = async (req, res, next) => {
  try {
    const applications = await getIncomingProjectApplications(getAuthUserId(req));

    res.status(200).json({ applications });
  } catch (error) {
    next(error);
  }
};

export const acceptApplicationController: RequestHandler = async (req, res, next) => {
  try {
    const application = await acceptProjectApplication(
      getRequiredParam(req, "id"),
      getAuthUserId(req)
    );

    res.status(200).json({ application });
  } catch (error) {
    next(error);
  }
};

export const rejectApplicationController: RequestHandler = async (req, res, next) => {
  try {
    const application = await rejectProjectApplication(
      getRequiredParam(req, "id"),
      getAuthUserId(req)
    );

    res.status(200).json({ application });
  } catch (error) {
    next(error);
  }
};
