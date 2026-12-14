import { type RequestHandler } from "express";

import {
  getMyInvites,
  getProjectInvites,
  inviteToRole,
  respondToInvite,
} from "../services/invites.service.js";
import { getReviewState, submitReview } from "../services/reviews.service.js";
import { getAuthUserId, getRequiredParam } from "../utils/request.js";
import {
  type CreateInviteBody,
  type CreateReviewBody,
  type RespondInviteBody,
} from "../validators/invite.validator.js";

export const createInviteController: RequestHandler = async (req, res, next) => {
  try {
    const invite = await inviteToRole(
      getRequiredParam(req, "id"),
      getRequiredParam(req, "roleId"),
      getAuthUserId(req),
      (req.body as CreateInviteBody).userId
    );

    res.status(201).json({ invite });
  } catch (error) {
    next(error);
  }
};

export const getProjectInvitesController: RequestHandler = async (req, res, next) => {
  try {
    const invites = await getProjectInvites(getRequiredParam(req, "id"), getAuthUserId(req));

    res.status(200).json({ invites });
  } catch (error) {
    next(error);
  }
};

export const getMyInvitesController: RequestHandler = async (req, res, next) => {
  try {
    const invites = await getMyInvites(getAuthUserId(req));

    res.status(200).json({ invites });
  } catch (error) {
    next(error);
  }
};

export const respondInviteController: RequestHandler = async (req, res, next) => {
  try {
    const invite = await respondToInvite(
      getRequiredParam(req, "inviteId"),
      getAuthUserId(req),
      (req.body as RespondInviteBody).action
    );

    res.status(200).json({ invite });
  } catch (error) {
    next(error);
  }
};

export const getReviewStateController: RequestHandler = async (req, res, next) => {
  try {
    const state = await getReviewState(getRequiredParam(req, "id"), getAuthUserId(req));

    res.status(200).json(state);
  } catch (error) {
    next(error);
  }
};

export const createReviewController: RequestHandler = async (req, res, next) => {
  try {
    await submitReview(
      getRequiredParam(req, "id"),
      getAuthUserId(req),
      req.body as CreateReviewBody
    );

    res.status(201).json({ message: "Review saved" });
  } catch (error) {
    next(error);
  }
};
