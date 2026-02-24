const express = require("express");
const router = express.Router();
const {
  getAllOrganizers,
  getOrganizerById,
  followOrganizer,
  unfollowOrganizer,
  updatePreferences,
  getPreferences,
  getProfile,
  updateProfile,
} = require("../controllers/participant.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireParticipant } = require("../middlewares/role.middleware");

/**
 * @route   GET /api/organizers
 * @desc    Get all organizers (for participants to browse)
 * @access  Public (but better UX when authenticated)
 */
router.get("/organizers", getAllOrganizers);

/**
 * @route   GET /api/organizers/:id
 * @desc    Get organizer details by ID
 * @access  Public
 */
router.get("/organizers/:id", getOrganizerById);

/**
 * @route   POST /api/organizers/:id/follow
 * @desc    Follow an organizer
 * @access  Private/Participant
 */
router.post("/organizers/:id/follow", authenticate, requireParticipant, followOrganizer);

/**
 * @route   DELETE /api/organizers/:id/follow
 * @desc    Unfollow an organizer
 * @access  Private/Participant
 */
router.delete("/organizers/:id/follow", authenticate, requireParticipant, unfollowOrganizer);

/**
 * @route   DELETE /api/participants/unfollow/:id
 * @desc    Unfollow an organizer (alternative endpoint)
 * @access  Private/Participant
 */
router.delete("/participants/unfollow/:id", authenticate, requireParticipant, unfollowOrganizer);

/**
 * @route   GET /api/participants/preferences
 * @desc    Get user preferences
 * @access  Private/Participant
 */
router.get("/participants/preferences", authenticate, requireParticipant, getPreferences);

/**
 * @route   PUT /api/participants/preferences
 * @desc    Update user preferences (interests and followed clubs)
 * @access  Private/Participant
 */
router.put("/participants/preferences", authenticate, requireParticipant, updatePreferences);

/**
 * @route   GET /api/participants/profile
 * @desc    Get participant profile
 * @access  Private/Participant
 */
router.get("/participants/profile", authenticate, requireParticipant, getProfile);

/**
 * @route   PUT /api/participants/profile
 * @desc    Update participant profile
 * @access  Private/Participant
 */
router.put("/participants/profile", authenticate, requireParticipant, updateProfile);

module.exports = router;
