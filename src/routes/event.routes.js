const express = require("express");
const router = express.Router();
const {
  createEvent,
  getAllEvents,
  getTrendingEvents,
  getEventById,
  updateEvent,
  publishEvent,
  deleteEvent,
  getOrganizerDashboard,
} = require("../controllers/event.controller");
const { authenticate, optionalAuthenticate } = require("../middlewares/auth.middleware");
const { requireOrganizer } = require("../middlewares/role.middleware");

/**
 * @route   GET /api/events/trending
 * @desc    Get trending events (Top 5 in 24h)
 * @access  Public
 */
router.get("/events/trending", getTrendingEvents);

/**
 * @route   GET /api/events/organizer/dashboard
 * @desc    Get organizer's events with analytics
 * @access  Private/Organizer
 */
router.get("/events/organizer/dashboard", authenticate, requireOrganizer, getOrganizerDashboard);

/**
 * @route   POST /api/events
 * @desc    Create a new event (draft)
 * @access  Private/Organizer
 */
router.post("/events", authenticate, requireOrganizer, createEvent);

/**
 * @route   GET /api/events
 * @desc    Get all events (with filters)
 * @access  Public (but better UX when authenticated)
 */
router.get("/events", optionalAuthenticate, getAllEvents);

/**
 * @route   PATCH /api/events/:id/publish
 * @desc    Publish event
 * @access  Private/Organizer (own events only)
 * @note    MUST come BEFORE /events/:id to avoid route collision
 */
router.patch("/events/:id/publish", authenticate, requireOrganizer, publishEvent);

/**
 * @route   GET /api/events/:id
 * @desc    Get event by ID
 * @access  Public (published events) / Private (draft events for organizer)
 */
router.get("/events/:id", optionalAuthenticate, getEventById);

/**
 * @route   PUT /api/events/:id
 * @desc    Update event
 * @access  Private/Organizer (own events only)
 */
router.put("/events/:id", authenticate, requireOrganizer, updateEvent);

/**
 * @route   DELETE /api/events/:id
 * @desc    Delete event
 * @access  Private/Organizer (own draft events) or Admin
 */
router.delete("/events/:id", (req, res, next) => {
  console.log("🔴 DELETE ROUTE HIT - Event ID:", req.params.id);
  next();
}, authenticate, deleteEvent);

module.exports = router;
