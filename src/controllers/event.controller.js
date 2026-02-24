const Event = require("../models/event");
const User = require("../models/user");

/**
 * Create a new event (Draft)
 * POST /api/events
 */
const createEvent = async (req, res, next) => {
  try {
    console.log("=== CREATE EVENT DEBUG ===");
    console.log("req.user:", req.user);
    console.log("req.user.userId:", req.user.userId);
    console.log("req.user.role:", req.user.role);
    console.log("req.body:", req.body);
    
    if (req.user.role !== "ORGANIZER") {
      return res.status(403).json({
        success: false,
        message: "Only organizers can create events",
      });
    }
    
    const eventData = {
      ...req.body,
      organizerId: req.user.userId,
      status: "DRAFT",
    };
    
    console.log("eventData.organizerId:", eventData.organizerId);
    console.log("typeof eventData.organizerId:", typeof eventData.organizerId);
    
    // Validate event type specific data
    if (eventData.eventType === "MERCHANDISE") {
      if (!eventData.merchandise || !eventData.merchandise.stockQuantity) {
        return res.status(400).json({
          success: false,
          message: "Merchandise events require stock quantity",
        });
      }
    }
    
    const event = new Event(eventData);
    await event.save();
    
    console.log("✅ Event saved successfully!");
    console.log("Event ID:", event._id);
    
    const response = {
      success: true,
      message: "Event created successfully as draft",
      data: { event },
    };
    
    console.log("Sending response:", JSON.stringify(response, null, 2));
    
    res.status(201).json(response);
  } catch (error) {
    console.error("Event creation error:", error);
    console.error("Error message:", error.message);
    
    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      console.error("Validation errors:", errors);
      return res.status(400).json({
        success: false,
        message: "Validation failed: " + errors.join(', '),
        errors: errors,
      });
    }
    
    // Handle cast errors (invalid ObjectId, etc.)
    if (error.name === 'CastError') {
      console.error("Cast error:", error.message);
      return res.status(400).json({
        success: false,
        message: `Invalid ${error.path}: ${error.value}`,
      });
    }
    
    next(error);
  }
};

/**
 * Get all events (with filters)
 * GET /api/events
 */
const getAllEvents = async (req, res, next) => {
  try {
    const {
      status,
      eventType,
      eligibility,
      search,
      organizerId,
      tags,
      startDate,
      endDate,
      followedOnly,
    } = req.query;
    
    const filter = {};
    
    // Public users can only see published events
    if (!req.user || req.user.role === "PARTICIPANT") {
      filter.status = { $in: ["PUBLISHED", "ONGOING", "COMPLETED"] };
    }
    
    // Organizer can see only their events
    if (req.user && req.user.role === "ORGANIZER" && !organizerId) {
      filter.organizerId = req.user.userId;
    } else if (organizerId) {
      filter.organizerId = organizerId;
    }
    
    // Apply filters
    if (status) filter.status = status;
    if (eventType) filter.eventType = eventType;
    if (eligibility) filter.eligibility = eligibility;
    if (tags) filter.eventTags = { $in: tags.split(",") };
    
    // Date range filter
    if (startDate || endDate) {
      filter.eventStartDate = {};
      if (startDate) filter.eventStartDate.$gte = new Date(startDate);
      if (endDate) filter.eventStartDate.$lte = new Date(endDate);
    }
    
    // Followed clubs filter (for participants)
    if (followedOnly === "true" && req.user && req.user.role === "PARTICIPANT") {
      const user = await User.findById(req.user.userId);
      if (user.followedClubs && user.followedClubs.length > 0) {
        filter.organizerId = { $in: user.followedClubs };
      }
    }
    
    let events = await Event.find(filter)
      .populate("organizerId", "organizerName category")
      .sort({ eventStartDate: 1 });
    
    // Search filter (applied after fetch for simplicity)
    if (search) {
      const searchLower = search.toLowerCase();
      events = events.filter(
        (event) =>
          event.eventName.toLowerCase().includes(searchLower) ||
          event.eventDescription.toLowerCase().includes(searchLower) ||
          (event.organizerId &&
            event.organizerId.organizerName.toLowerCase().includes(searchLower))
      );
    }
    
    res.json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get trending events (Top 5 in last 24h)
 * GET /api/events/trending
 */
const getTrendingEvents = async (req, res, next) => {
  try {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const events = await Event.find({
      status: "PUBLISHED",
      createdAt: { $gte: oneDayAgo },
    })
      .populate("organizerId", "organizerName category")
      .sort({ currentRegistrations: -1 })
      .limit(5);
    
    res.json({
      success: true,
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get event by ID
 * GET /api/events/:id
 */
const getEventById = async (req, res, next) => {
  try {
    console.log(`🔍 [getEventById] Looking for event with ID: ${req.params.id}`);
    const event = await Event.findById(req.params.id).populate(
      "organizerId",
      "organizerName category description contactEmail"
    );
    
    if (!event) {
      console.log(`❌ [getEventById] Event not found with ID: ${req.params.id}`);
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    
    console.log(`✅ [getEventById] Found event: ${event.eventName}, status: ${event.status}`);
    
    // Check permissions
    if (event.status === "DRAFT") {
      console.log(`🔒 [getEventById] Event is DRAFT, checking permissions...`);
      if (
        !req.user ||
        (req.user.role === "ORGANIZER" &&
          event.organizerId._id.toString() !== req.user.userId) ||
        req.user.role === "PARTICIPANT"
      ) {
        console.log(`❌ [getEventById] User not authorized to view DRAFT event`);
        return res.status(403).json({
          success: false,
          message: "Draft events are only visible to their organizers",
        });
      }
    }
    
    console.log(`📤 [getEventById] Sending event data to client`);
    res.json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error(`💥 [getEventById] Error:`, error);
    next(error);
  }
};

/**
 * Update event
 * PUT /api/events/:id
 */
const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    
    // Check ownership - ensure both are strings for comparison
    const eventOrganizerStr = String(event.organizerId);
    const requestingUserStr = String(req.user.userId);
    
    if (eventOrganizerStr !== requestingUserStr) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own events",
      });
    }
    
    // Apply editing rules based on status
    const allowedUpdates = getAllowedUpdates(event.status, req.body);
    
    if (!allowedUpdates.allowed) {
      return res.status(400).json({
        success: false,
        message: allowedUpdates.message,
      });
    }
    
    // Update allowed fields
    Object.keys(allowedUpdates.fields).forEach((key) => {
      event[key] = allowedUpdates.fields[key];
    });
    
    await event.save();
    
    res.json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper function to determine allowed updates based on event status
 */
const getAllowedUpdates = (status, updates) => {
  switch (status) {
    case "DRAFT":
      // Full editing allowed
      return { allowed: true, fields: updates };
      
    case "PUBLISHED":
      // Limited updates: description, deadline extension, limit increase, close registrations
      const allowedFields = {};
      const allowedKeys = [
        "eventDescription",
        "registrationDeadline",
        "registrationLimit",
      ];
      
      Object.keys(updates).forEach((key) => {
        if (allowedKeys.includes(key)) {
          allowedFields[key] = updates[key];
        }
      });
      
      if (updates.status === "CLOSED") {
        allowedFields.status = "CLOSED";
      }
      
      return { allowed: true, fields: allowedFields };
      
    case "ONGOING":
    case "COMPLETED":
      // Only status changes allowed
      if (updates.status && ["COMPLETED", "CLOSED"].includes(updates.status)) {
        return { allowed: true, fields: { status: updates.status } };
      }
      return {
        allowed: false,
        message: "Only status changes are allowed for ongoing/completed events",
      };
      
    case "CLOSED":
      return {
        allowed: false,
        message: "Closed events cannot be edited",
      };
      
    default:
      return { allowed: false, message: "Invalid event status" };
  }
};

/**
 * Publish event
 * POST /api/events/:id/publish
 */
const publishEvent = async (req, res, next) => {
  try {
    console.log("=== PUBLISH EVENT ===");
    console.log("Event ID:", req.params.id);
    console.log("User:", req.user);
    
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      console.log("❌ Event not found");
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    
    console.log("Event found:", event.eventName);
    console.log("Event organizer (raw):", event.organizerId);
    console.log("Event organizer (toString):", event.organizerId.toString());
    console.log("Requesting user (raw):", req.user.userId);
    console.log("Requesting user type:", typeof req.user.userId);
    console.log("Requesting user constructor:", req.user.userId?.constructor?.name);
    
    // Check ownership - ensure both are strings for comparison
    const eventOrganizerStr = String(event.organizerId);
    const requestingUserStr = String(req.user.userId);
    
    console.log("Comparing (strings):");
    console.log("  eventOrganizerStr:", eventOrganizerStr);
    console.log("  requestingUserStr:", requestingUserStr);
    console.log("  Are they equal?", eventOrganizerStr === requestingUserStr);
    
    if (eventOrganizerStr !== requestingUserStr) {
      console.log("❌ Permission denied - not owner");
      return res.status(403).json({
        success: false,
        message: "You can only publish your own events",
      });
    }
    
    if (event.status !== "DRAFT") {
      console.log("❌ Cannot publish - event status is", event.status);
      return res.status(400).json({
        success: false,
        message: "Only draft events can be published",
      });
    }
    
    console.log("✅ Publishing event...");
    event.status = "PUBLISHED";
    await event.save();
    console.log("✅ Event published successfully!");
    
    // TODO: Send notification to followers via Discord webhook
    
    res.json({
      success: true,
      message: "Event published successfully",
      data: event,
    });
  } catch (error) {
    console.error("Publish event error:", error);
    next(error);
  }
};

/**
 * Delete event
 * DELETE /api/events/:id
 */
const deleteEvent = async (req, res, next) => {
  try {
    console.log("=== DELETE EVENT ===");
    console.log("Event ID:", req.params.id);
    console.log("User:", req.user);
    
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      console.log("❌ Event not found");
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    
    console.log("Event found:", event.eventName, "Status:", event.status);
    console.log("Event organizer:", event.organizerId.toString());
    console.log("Requesting user:", req.user.userId);
    console.log("req.user.userId type:", typeof req.user.userId);
    console.log("req.user.userId value:", req.user.userId.toString ? req.user.userId.toString() : req.user.userId);
    
    // Check ownership or admin
    // Convert both to strings for comparison
    const eventOrganizerStr = event.organizerId.toString();
    const requestingUserStr = req.user.userId.toString ? req.user.userId.toString() : String(req.user.userId);
    
    console.log("Comparing:", eventOrganizerStr, "===", requestingUserStr);
    console.log("Are they equal?", eventOrganizerStr === requestingUserStr);
    
    if (
      eventOrganizerStr !== requestingUserStr &&
      req.user.role !== "ADMIN"
    ) {
      console.log("❌ Permission denied - not owner or admin");
      return res.status(403).json({
        success: false,
        message: "You can only delete your own events",
      });
    }
    
    // Organizers can delete their own draft events
    // Admins can delete any event
    // Published events with registrations should warn but allow deletion
    if (event.status !== "DRAFT" && req.user.role !== "ADMIN") {
      console.log("❌ Cannot delete - event is", event.status, "and user is not admin");
      return res.status(400).json({
        success: false,
        message: `Cannot delete ${event.status.toLowerCase()} events. Only draft events can be deleted by organizers.`,
      });
    }
    
    // Warn if deleting event with registrations
    if (event.currentRegistrations > 0) {
      console.log("⚠️ Warning: Deleting event with", event.currentRegistrations, "registrations");
    }
    
    console.log("✅ Deleting event...");
    await Event.deleteOne({ _id: req.params.id });
    console.log("✅ Event deleted successfully!");
    
    res.json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    console.error("Delete event error:", error);
    next(error);
  }
};

/**
 * Get organizer's events with analytics
 * GET /api/events/organizer/dashboard
 */
const getOrganizerDashboard = async (req, res, next) => {
  try {
    if (req.user.role !== "ORGANIZER") {
      return res.status(403).json({
        success: false,
        message: "Only organizers can access this",
      });
    }
    
    const events = await Event.find({ organizerId: req.user.userId }).sort({
      createdAt: -1,
    });
    
    // Separate by status
    const draft = events.filter((e) => e.status === "DRAFT");
    const published = events.filter((e) => e.status === "PUBLISHED");
    const ongoing = events.filter((e) => e.status === "ONGOING");
    const completed = events.filter((e) => e.status === "COMPLETED");
    const closed = events.filter((e) => e.status === "CLOSED");
    
    // Calculate analytics for completed events
    const analytics = {
      totalEvents: events.length,
      totalRevenue: events.reduce((sum, e) => sum + (e.analytics.totalRevenue || 0), 0),
      totalRegistrations: events.reduce((sum, e) => sum + e.currentRegistrations, 0),
      totalAttendance: events.reduce((sum, e) => sum + (e.analytics.totalAttendance || 0), 0),
    };
    
    res.json({
      success: true,
      data: {
        events: {
          draft,
          published,
          ongoing,
          completed,
          closed,
        },
        analytics,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  getAllEvents,
  getTrendingEvents,
  getEventById,
  updateEvent,
  publishEvent,
  deleteEvent,
  getOrganizerDashboard,
};
