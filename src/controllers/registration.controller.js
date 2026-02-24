const Registration = require("../models/registration");
const Event = require("../models/event");
const User = require("../models/user");
const QRCode = require("qrcode");
const { sendRegistrationConfirmation, sendPaymentStatusEmail, sendCancellationEmail } = require("../utils/email");

// Register for an event
exports.registerForEvent = async (req, res) => {
  try {
    console.log('🎫 [registerForEvent] Start');
    const { eventId } = req.params;
    const participantId = req.user.userId;
    const { customFormData, merchandiseDetails } = req.body || {};
    
    console.log('📝 [registerForEvent] Event ID:', eventId);
    console.log('👤 [registerForEvent] Participant ID:', participantId);
    console.log('📦 [registerForEvent] Body:', req.body);

    // Fetch event
    const event = await Event.findById(eventId);
    if (!event) {
      console.log('❌ [registerForEvent] Event not found');
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    
    console.log('✅ [registerForEvent] Event found:', event.eventName, 'Type:', event.eventType);

    // Fetch participant
    const participant = await User.findById(participantId);
    if (!participant || participant.role !== "PARTICIPANT") {
      console.log('❌ [registerForEvent] Invalid participant');
      return res.status(403).json({ success: false, message: "Only participants can register for events" });
    }
    
    console.log('✅ [registerForEvent] Participant found:', participant.email);

    // Check eligibility
    const eligibilityCheck = event.canRegister(participant.participantType);
    if (!eligibilityCheck.allowed) {
      console.log('❌ [registerForEvent] Not eligible:', eligibilityCheck.reason);
      return res.status(400).json({ success: false, message: eligibilityCheck.reason });
    }

    // Check for duplicate registration
    const existingRegistration = await Registration.findOne({
      participantId,
      eventId,
      status: { $in: ["PENDING", "CONFIRMED", "COMPLETED"] },
    });
    if (existingRegistration) {
      console.log('❌ [registerForEvent] Duplicate registration found');
      return res.status(400).json({ success: false, message: "You are already registered for this event" });
    }

    // Validate event-specific requirements
    if (event.eventType === "NORMAL") {
      // Validate custom form data if provided
      if (event.customForm && event.customForm.fields && event.customForm.fields.length > 0) {
        const requiredFields = event.customForm.fields.filter(f => f.isRequired);
        for (const field of requiredFields) {
          if (!customFormData || !customFormData[field.fieldName]) {
            return res.status(400).json({ 
              message: `Required field missing: ${field.fieldName}` 
            });
          }
        }
      }
    } else if (event.eventType === "MERCHANDISE") {
      // Validate merchandise details
      if (!merchandiseDetails) {
        return res.status(400).json({ message: "Merchandise details are required" });
      }

      // Validate selected options
      const { selectedSize, selectedColor, selectedVariant, quantity } = merchandiseDetails;
      
      if (event.merchandise.itemDetails.sizes?.length > 0 && !selectedSize) {
        return res.status(400).json({ message: "Please select a size" });
      }
      if (event.merchandise.itemDetails.colors?.length > 0 && !selectedColor) {
        return res.status(400).json({ message: "Please select a color" });
      }

      // Check quantity limits
      const requestedQuantity = quantity || 1;
      if (requestedQuantity > event.merchandise.purchaseLimitPerParticipant) {
        return res.status(400).json({ 
          message: `Maximum ${event.merchandise.purchaseLimitPerParticipant} items allowed per participant` 
        });
      }

      // Check stock
      if (event.merchandise.stockQuantity !== undefined) {
        if (event.currentRegistrations >= event.merchandise.stockQuantity) {
          return res.status(400).json({ message: "Item out of stock" });
        }
      }
    }

    // Generate ticket ID
    const ticketId = Registration.generateTicketId();

    // Calculate payment
    let paymentStatus = "FREE";
    let paymentProofStatus = "NOT_REQUIRED";
    let amountPaid = 0;
    if (event.registrationFee > 0) {
      paymentStatus = "PENDING";
      paymentProofStatus = "PENDING"; // Set to PENDING for paid events
      if (event.eventType === "MERCHANDISE" && merchandiseDetails?.quantity) {
        amountPaid = event.registrationFee * merchandiseDetails.quantity;
      } else {
        amountPaid = event.registrationFee;
      }
    }

    // Generate QR Code
    const qrData = JSON.stringify({
      ticketId,
      eventId: event._id,
      participantId,
      eventName: event.eventName,
    });
    const qrCode = await QRCode.toDataURL(qrData);

    // Create registration
    const registration = new Registration({
      participantId,
      eventId,
      ticketId,
      qrCode,
      paymentStatus,
      paymentProofStatus,
      amountPaid,
      customFormData: event.eventType === "NORMAL" ? customFormData : undefined,
      merchandiseDetails: event.eventType === "MERCHANDISE" ? merchandiseDetails : undefined,
      status: paymentStatus === "PENDING" ? "PENDING" : "CONFIRMED",
    });

    console.log('💾 [registerForEvent] Saving registration...');
    await registration.save();

    // Update event registration count
    event.currentRegistrations += 1;
    await event.save();
    console.log('✅ [registerForEvent] Event registration count updated:', event.currentRegistrations);

    // Populate and return
    const populatedRegistration = await Registration.findById(registration._id)
      .populate("eventId", "eventName eventStartDate eventEndDate eventType")
      .populate("participantId", "firstName lastName email");

    // Send confirmation email
    try {
      await sendRegistrationConfirmation({
        participant: {
          name: participant.name || `${participant.firstName} ${participant.lastName}`,
          email: participant.email,
        },
        event: {
          title: event.eventName,
          date: event.eventStartDate,
          venue: event.location || 'TBA',
          isPaid: event.registrationFee > 0,
          price: event.registrationFee,
          organizer: event.organizerId,
        },
        ticketId: registration.ticketId,
        qrCode: registration.qrCode,
        paymentStatus: registration.paymentStatus,
      });
      console.log('📧 [registerForEvent] Confirmation email sent');
    } catch (emailError) {
      console.error('⚠️ [registerForEvent] Email sending failed, but registration was successful:', emailError);
    }

    console.log('🎉 [registerForEvent] Registration complete!');
    res.status(201).json({
      success: true,
      message: "Registration successful",
      registration: populatedRegistration,
    });
  } catch (error) {
    console.error("💥 [registerForEvent] Error:", error);
    console.error("Stack:", error.stack);
    res.status(500).json({ 
      success: false,
      message: "Failed to register for event", 
      error: process.env.NODE_ENV === 'development' ? error.message : undefined 
    });
  }
};

// Get participant's registrations
exports.getMyRegistrations = async (req, res) => {
  try {
    console.log('📋 [getMyRegistrations] Start - User:', req.user?.userId, 'Role:', req.user?.role);
    
    if (!req.user || !req.user.userId) {
      console.error('❌ [getMyRegistrations] No user in request');
      return res.status(401).json({ 
        success: false,
        message: "Authentication required" 
      });
    }
    
    const participantId = req.user.userId;
    const { status, eventType } = req.query;

    const filter = { participantId };
    if (status) {
      filter.status = status;
    }

    console.log('🔍 [getMyRegistrations] Finding registrations with filter:', filter);
    const registrations = await Registration.find(filter)
      .populate("eventId")
      .sort({ registrationDate: -1 });

    console.log(`✅ [getMyRegistrations] Found ${registrations.length} registrations`);

    // Filter by eventType if provided
    let filteredRegistrations = registrations;
    if (eventType) {
      filteredRegistrations = registrations.filter(
        reg => reg.eventId && reg.eventId.eventType === eventType
      );
      console.log(`🔍 [getMyRegistrations] Filtered to ${filteredRegistrations.length} registrations by eventType`);
    }

    console.log('📤 [getMyRegistrations] Sending response');
    res.status(200).json({ 
      success: true,
      registrations: filteredRegistrations 
    });
  } catch (error) {
    console.error("💥 [getMyRegistrations] Error:", error);
    console.error("Stack:", error.stack);
    res.status(500).json({ 
      success: false,
      message: "Failed to fetch registrations", 
      error: process.env.NODE_ENV === 'development' ? error.message : undefined 
    });
  }
};

// Get registration by ID
exports.getRegistrationById = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const registration = await Registration.findById(registrationId)
      .populate("eventId")
      .populate("participantId", "firstName lastName email contactNumber");

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    // Check access rights
    if (userRole === "PARTICIPANT" && registration.participantId._id.toString() !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (userRole === "ORGANIZER" && registration.eventId.organizerId.toString() !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.status(200).json({ registration });
  } catch (error) {
    console.error("Error in getRegistrationById:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Cancel registration
exports.cancelRegistration = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const participantId = req.user.userId;
    const { cancellationReason } = req.body;

    const registration = await Registration.findById(registrationId).populate("eventId");
    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    // Check ownership
    if (registration.participantId.toString() !== participantId) {
      return res.status(403).json({ message: "You can only cancel your own registrations" });
    }

    // Check if already cancelled
    if (registration.status === "CANCELLED") {
      return res.status(400).json({ message: "Registration is already cancelled" });
    }

    // Check if event has already started
    const now = new Date();
    if (registration.eventId.eventStartDate < now) {
      return res.status(400).json({ message: "Cannot cancel registration after event has started" });
    }

    // Update registration status
    registration.status = "CANCELLED";
    registration.cancellationReason = cancellationReason;
    registration.cancelledAt = new Date();

    // Handle refund if paid
    if (registration.paymentStatus === "PAID") {
      registration.paymentStatus = "REFUNDED";
    }

    await registration.save();

    // Update event registration count
    const event = registration.eventId;
    event.currentRegistrations = Math.max(0, event.currentRegistrations - 1);
    await event.save();

    // Send cancellation email
    sendCancellationEmail(registration.participantId.email, {
      eventName: event.eventName,
      cancellationReason,
    });

    res.status(200).json({
      message: "Registration cancelled successfully",
      registration,
    });
  } catch (error) {
    console.error("Error in cancelRegistration:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Upload payment proof (for merchandise)
exports.uploadPaymentProof = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const participantId = req.user.userId;
    const { paymentProof } = req.body;

    console.log('💳 [uploadPaymentProof] Start');
    console.log('📝 Registration ID:', registrationId);
    console.log('👤 Participant ID from token:', participantId, 'Type:', typeof participantId);

    if (!paymentProof) {
      console.log('❌ No payment proof provided');
      return res.status(400).json({ success: false, message: "Payment proof is required" });
    }

    const registration = await Registration.findById(registrationId).populate("eventId");
    if (!registration) {
      console.log('❌ Registration not found');
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    console.log('✅ Registration found');
    console.log('📋 Registration participantId:', registration.participantId.toString());
    console.log('📋 Registration participantId type:', typeof registration.participantId);

    // FIXED: Ensure both are strings for comparison
    const registrationParticipantId = registration.participantId.toString();
    const tokenParticipantId = participantId.toString();
    
    console.log('🔍 Comparing:', registrationParticipantId, '===', tokenParticipantId);

    if (registrationParticipantId !== tokenParticipantId) {
      console.log('❌ Access denied - participant mismatch');
      return res.status(403).json({ 
        success: false,
        message: "Access denied - You can only upload payment proof for your own registrations" 
      });
    }

    console.log('✅ Ownership verified');

    // Check if event requires payment
    if (!registration.eventId || !registration.eventId.registrationFee || registration.eventId.registrationFee === 0) {
      console.log('❌ Event is free');
      return res.status(400).json({ 
        success: false,
        message: "This event is free, no payment proof needed" 
      });
    }

    console.log('💰 Event fee:', registration.eventId.registrationFee);

    // Update payment proof
    registration.paymentProof = paymentProof;
    registration.paymentProofStatus = "PENDING";
    registration.paymentStatus = "PENDING"; // Update main payment status too
    await registration.save();

    console.log('✅ Payment proof uploaded successfully');

    res.status(200).json({
      success: true,
      message: "Payment proof uploaded successfully. Waiting for organizer approval.",
      registration,
    });
  } catch (error) {
    console.error("❌ Error in uploadPaymentProof:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error", 
      error: error.message 
    });
  }
};

// Get all registrations for an event (Organizer)
exports.getEventRegistrations = async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizerId = req.user.userId;
    const { status, attended } = req.query;

    console.log('📋 [getEventRegistrations] Start');
    console.log('🎪 Event ID:', eventId);
    console.log('👤 Organizer ID from token:', organizerId, 'Type:', typeof organizerId);

    // Verify organizer owns the event
    const event = await Event.findById(eventId);
    if (!event) {
      console.log('❌ Event not found');
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    console.log('✅ Event found:', event.eventName);
    console.log('📋 Event organizerId:', event.organizerId.toString());
    console.log('📋 Event organizerId type:', typeof event.organizerId);

    // FIXED: Ensure both are strings for comparison
    const eventOrganizerId = event.organizerId.toString();
    const tokenOrganizerId = organizerId.toString();
    
    console.log('🔍 Comparing:', eventOrganizerId, '===', tokenOrganizerId);

    if (eventOrganizerId !== tokenOrganizerId) {
      console.log('❌ Access denied - organizer mismatch');
      return res.status(403).json({ 
        success: false,
        message: "Access denied - You can only view registrations for your own events" 
      });
    }

    console.log('✅ Ownership verified');

    // Build filter
    const filter = { eventId };
    if (status) {
      filter.status = status;
    }
    if (attended !== undefined) {
      filter.attended = attended === "true";
    }

    console.log('🔍 Finding registrations with filter:', filter);

    const registrations = await Registration.find(filter)
      .populate("participantId", "name email contactNumber participantType")
      .populate("eventId", "eventName registrationFee")
      .sort({ registrationDate: -1 });

    console.log(`✅ Found ${registrations.length} registrations`);

    res.status(200).json({
      success: true,
      event: {
        eventName: event.eventName,
        totalRegistrations: registrations.length,
      },
      registrations,
    });
  } catch (error) {
    console.error("❌ Error in getEventRegistrations:", error);
    console.error("Stack:", error.stack);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Approve/Reject payment proof (Organizer)
exports.reviewPaymentProof = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const organizerId = req.user.userId;
    const { action, rejectionReason } = req.body; // action: "APPROVE" or "REJECT"

    console.log('💳 [reviewPaymentProof] Start');
    console.log('📝 Registration ID:', registrationId);
    console.log('👤 Organizer ID from token:', organizerId, 'Type:', typeof organizerId);
    console.log('🎬 Action:', action);

    if (!["APPROVE", "REJECT"].includes(action)) {
      console.log('❌ Invalid action');
      return res.status(400).json({ success: false, message: "Invalid action" });
    }

    const registration = await Registration.findById(registrationId).populate("eventId");
    if (!registration) {
      console.log('❌ Registration not found');
      return res.status(404).json({ success: false, message: "Registration not found" });
    }

    console.log('✅ Registration found');
    console.log('📋 Event organizerId:', registration.eventId.organizerId.toString());

    // FIXED: Ensure both are strings for comparison
    const eventOrganizerId = registration.eventId.organizerId.toString();
    const tokenOrganizerId = organizerId.toString();
    
    console.log('🔍 Comparing:', eventOrganizerId, '===', tokenOrganizerId);

    // Verify organizer owns the event
    if (eventOrganizerId !== tokenOrganizerId) {
      console.log('❌ Access denied - organizer mismatch');
      return res.status(403).json({ 
        success: false,
        message: "Access denied - You can only review payments for your own events" 
      });
    }

    console.log('✅ Ownership verified');

    // Check if payment proof is pending
    if (registration.paymentProofStatus !== "PENDING") {
      console.log('❌ Payment proof is not pending review. Current status:', registration.paymentProofStatus);
      return res.status(400).json({ 
        success: false,
        message: "Payment proof is not pending review" 
      });
    }

    console.log('✅ Payment proof status is PENDING');

    if (action === "APPROVE") {
      console.log('✅ Approving payment');
      registration.paymentProofStatus = "APPROVED";
      registration.paymentStatus = "PAID";
      registration.status = "CONFIRMED";
    } else {
      console.log('❌ Rejecting payment');
      registration.paymentProofStatus = "REJECTED";
      if (rejectionReason) {
        registration.paymentProofRejectionReason = rejectionReason;
        console.log('📝 Rejection reason:', rejectionReason);
      }
    }

    await registration.save();
    console.log('💾 Registration updated successfully');

    // Send payment status email
    const participantEmail = registration.participantId?.email || 'unknown';
    console.log('📧 Sending email to:', participantEmail);
    
    sendPaymentStatusEmail(participantEmail, {
      eventName: registration.eventId.eventName,
      status: registration.paymentStatus,
      rejectionReason: registration.paymentProofRejectionReason,
    });

    res.status(200).json({
      success: true,
      message: `Payment proof ${action.toLowerCase()}ed successfully`,
      registration,
    });
  } catch (error) {
    console.error("❌ Error in reviewPaymentProof:", error);
    console.error("Stack:", error.stack);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// Mark attendance (Organizer)
exports.markAttendance = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const organizerId = req.user.userId;

    const registration = await Registration.findById(registrationId).populate("eventId");
    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    // Verify organizer owns the event
    if (registration.eventId.organizerId.toString() !== organizerId) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Check if registration is confirmed
    if (registration.status !== "CONFIRMED") {
      return res.status(400).json({ message: "Can only mark attendance for confirmed registrations" });
    }

    // Mark attendance
    registration.attended = true;
    registration.attendanceMarkedAt = new Date();
    registration.attendanceMarkedBy = organizerId;
    registration.status = "COMPLETED";

    await registration.save();

    // Update event analytics
    const event = registration.eventId;
    event.analytics.totalAttendance += 1;
    await event.save();

    res.status(200).json({
      message: "Attendance marked successfully",
      registration,
    });
  } catch (error) {
    console.error("Error in markAttendance:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Mark attendance by QR scan (Organizer)
exports.markAttendanceByQR = async (req, res) => {
  try {
    const { ticketId } = req.body;
    const organizerId = req.user.userId;

    if (!ticketId) {
      return res.status(400).json({ message: "Ticket ID is required" });
    }

    const registration = await Registration.findOne({ ticketId }).populate("eventId");
    if (!registration) {
      return res.status(404).json({ message: "Invalid ticket" });
    }

    // Verify organizer owns the event
    if (registration.eventId.organizerId.toString() !== organizerId) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Check if already marked
    if (registration.attended) {
      return res.status(400).json({ message: "Attendance already marked" });
    }

    // Check if registration is confirmed
    if (registration.status !== "CONFIRMED") {
      return res.status(400).json({ message: "Can only mark attendance for confirmed registrations" });
    }

    // Mark attendance
    registration.attended = true;
    registration.attendanceMarkedAt = new Date();
    registration.attendanceMarkedBy = organizerId;
    registration.status = "COMPLETED";

    await registration.save();

    // Update event analytics
    const event = registration.eventId;
    event.analytics.totalAttendance += 1;
    await event.save();

    await registration.populate("participantId", "firstName lastName email");

    res.status(200).json({
      message: "Attendance marked successfully",
      registration,
    });
  } catch (error) {
    console.error("Error in markAttendanceByQR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Get registration statistics for an event (Organizer)
exports.getRegistrationStats = async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizerId = req.user.userId;

    // Verify organizer owns the event
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizerId.toString() !== organizerId) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Get registration counts
    const totalRegistrations = await Registration.countDocuments({ eventId });
    const confirmedRegistrations = await Registration.countDocuments({ 
      eventId, 
      status: "CONFIRMED" 
    });
    const pendingRegistrations = await Registration.countDocuments({ 
      eventId, 
      status: "PENDING" 
    });
    const cancelledRegistrations = await Registration.countDocuments({ 
      eventId, 
      status: "CANCELLED" 
    });
    const attendedCount = await Registration.countDocuments({ 
      eventId, 
      attended: true 
    });

    // Get payment stats
    const paidRegistrations = await Registration.countDocuments({ 
      eventId, 
      paymentStatus: "PAID" 
    });
    const pendingPayments = await Registration.countDocuments({ 
      eventId, 
      paymentStatus: "PENDING" 
    });

    // Calculate total revenue
    const registrations = await Registration.find({ 
      eventId, 
      paymentStatus: "PAID" 
    });
    const totalRevenue = registrations.reduce((sum, reg) => sum + (reg.amountPaid || 0), 0);

    res.status(200).json({
      eventName: event.eventName,
      statistics: {
        totalRegistrations,
        confirmedRegistrations,
        pendingRegistrations,
        cancelledRegistrations,
        attendedCount,
        attendanceRate: confirmedRegistrations > 0 
          ? ((attendedCount / confirmedRegistrations) * 100).toFixed(2) + "%" 
          : "0%",
        paidRegistrations,
        pendingPayments,
        totalRevenue,
        registrationLimit: event.registrationLimit,
        spotsRemaining: Math.max(0, event.registrationLimit - event.currentRegistrations),
      },
    });
  } catch (error) {
    console.error("Error in getRegistrationStats:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Download ticket (Participant)
exports.downloadTicket = async (req, res) => {
  try {
    const { registrationId } = req.params;
    const participantId = req.user.userId;

    const registration = await Registration.findById(registrationId)
      .populate("eventId")
      .populate("participantId", "firstName lastName email");

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    // Check ownership
    if (registration.participantId._id.toString() !== participantId) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Check if registration is confirmed
    if (registration.status !== "CONFIRMED" && registration.status !== "COMPLETED") {
      return res.status(400).json({ message: "Ticket is only available for confirmed registrations" });
    }

    // Return ticket data
    res.status(200).json({
      ticket: {
        ticketId: registration.ticketId,
        qrCode: registration.qrCode,
        participantName: `${registration.participantId.firstName} ${registration.participantId.lastName}`,
        participantEmail: registration.participantId.email,
        eventName: registration.eventId.eventName,
        eventStartDate: registration.eventId.eventStartDate,
        eventEndDate: registration.eventId.eventEndDate,
        registrationDate: registration.registrationDate,
        status: registration.status,
      },
    });
  } catch (error) {
    console.error("Error in downloadTicket:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
