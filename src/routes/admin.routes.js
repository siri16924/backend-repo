const express = require("express");
const router = express.Router();
const {
  createOrganizer,
  getOrganizers,
  getOrganizerById,
  updateOrganizerStatus,
  deleteOrganizer,
  getAllUsers,
  getDashboardStats,
  deleteUser,
  updateUserStatus,
  adminResetUserPassword,
} = require("../controllers/admin.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireAdmin } = require("../middlewares/role.middleware");

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

/**
 * @route   POST /api/admin/organizers
 * @desc    Create a new organizer account
 * @access  Private/Admin
 */
router.post("/organizers", createOrganizer);

/**
 * @route   GET /api/admin/organizers
 * @desc    Get all organizers
 * @access  Private/Admin
 */
router.get("/organizers", getOrganizers);

/**
 * @route   GET /api/admin/organizers/:id
 * @desc    Get organizer by ID
 * @access  Private/Admin
 */
router.get("/organizers/:id", getOrganizerById);

/**
 * @route   PATCH /api/admin/organizers/:id/status
 * @desc    Enable/disable organizer account
 * @access  Private/Admin
 */
router.patch("/organizers/:id/status", updateOrganizerStatus);

/**
 * @route   DELETE /api/admin/organizers/:id
 * @desc    Delete organizer account
 * @access  Private/Admin
 */
router.delete("/organizers/:id", deleteOrganizer);

/**
 * @route   GET /api/admin/users
 * @desc    Get all users (with optional filters)
 * @access  Private/Admin
 */
router.get("/users", getAllUsers);

/**
 * @route   GET /api/admin/stats
 * @desc    Get dashboard statistics
 * @access  Private/Admin
 */
router.get("/stats", getDashboardStats);

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Delete any user (except admins)
 * @access  Private/Admin
 */
router.delete("/users/:id", deleteUser);

/**
 * @route   PATCH /api/admin/users/:id/status
 * @desc    Enable/disable any user (except admins)
 * @access  Private/Admin
 */
router.patch("/users/:id/status", updateUserStatus);

/**
 * @route   POST /api/admin/users/:id/reset-password
 * @desc    Reset password for any user (except other admins)
 * @access  Private/Admin
 */
router.post("/users/:id/reset-password", adminResetUserPassword);

module.exports = router;
