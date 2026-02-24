const express = require("express");
const router = express.Router();
const {
  getProfile,
  updateProfile,
} = require("../controllers/organizer.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireOrganizer } = require("../middlewares/role.middleware");

/**
 * @route   GET /api/organizers/profile
 * @desc    Get organizer profile
 * @access  Private/Organizer
 */
router.get("/organizers/profile", authenticate, requireOrganizer, getProfile);

/**
 * @route   PUT /api/organizers/profile
 * @desc    Update organizer profile
 * @access  Private/Organizer
 */
router.put("/organizers/profile", authenticate, requireOrganizer, updateProfile);

module.exports = router;
