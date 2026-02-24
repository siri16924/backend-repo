const express = require("express");
const router = express.Router();
const registrationController = require("../controllers/registration.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/role.middleware");

// Participant Routes

// Register for an event
router.post(
  "/register/:eventId",
  authenticate,
  requireRole(["PARTICIPANT"]),
  registrationController.registerForEvent
);

// Get my registrations
router.get(
  "/my-registrations",
  authenticate,
  requireRole(["PARTICIPANT"]),
  registrationController.getMyRegistrations
);

// Get registration by ID (Participant can view their own, Organizer can view for their events)
router.get(
  "/:registrationId",
  authenticate,
  requireRole(["PARTICIPANT", "ORGANIZER", "ADMIN"]),
  registrationController.getRegistrationById
);

// Cancel registration
router.put(
  "/:registrationId/cancel",
  authenticate,
  requireRole(["PARTICIPANT"]),
  registrationController.cancelRegistration
);

// Upload payment proof
router.put(
  "/:registrationId/payment-proof",
  authenticate,
  requireRole(["PARTICIPANT"]),
  registrationController.uploadPaymentProof
);

// Download ticket
router.get(
  "/:registrationId/ticket",
  authenticate,
  requireRole(["PARTICIPANT"]),
  registrationController.downloadTicket
);

// Organizer Routes

// Get all registrations for an event
router.get(
  "/event/:eventId/registrations",
  authenticate,
  requireRole(["ORGANIZER", "ADMIN"]),
  registrationController.getEventRegistrations
);

// Get registration statistics for an event
router.get(
  "/event/:eventId/stats",
  authenticate,
  requireRole(["ORGANIZER", "ADMIN"]),
  registrationController.getRegistrationStats
);

// Review payment proof (approve/reject)
router.put(
  "/:registrationId/review-payment",
  authenticate,
  requireRole(["ORGANIZER", "ADMIN"]),
  registrationController.reviewPaymentProof
);

// Mark attendance
router.put(
  "/:registrationId/mark-attendance",
  authenticate,
  requireRole(["ORGANIZER", "ADMIN"]),
  registrationController.markAttendance
);

// Mark attendance by QR scan
router.post(
  "/mark-attendance-qr",
  authenticate,
  requireRole(["ORGANIZER", "ADMIN"]),
  registrationController.markAttendanceByQR
);

module.exports = router;
