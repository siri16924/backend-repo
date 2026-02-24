const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    // References
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    
    // Registration Info
    registrationDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "CANCELLED", "REJECTED", "COMPLETED"],
      default: "CONFIRMED",
    },
    
    // Ticket Info
    ticketId: {
      type: String,
      unique: true,
      required: true,
    },
    qrCode: {
      type: String, // Base64 encoded QR code or URL
    },
    
    // Payment Info
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "REFUNDED", "FREE"],
      default: "FREE",
    },
    amountPaid: {
      type: Number,
      default: 0,
    },
    
    // For Merchandise Events
    merchandiseDetails: {
      selectedSize: String,
      selectedColor: String,
      selectedVariant: String,
      quantity: {
        type: Number,
        default: 1,
      },
    },
    
    // Payment Proof (for merchandise)
    paymentProof: {
      type: String, // URL or base64
    },
    paymentProofStatus: {
      type: String,
      enum: ["NOT_REQUIRED", "PENDING", "APPROVED", "REJECTED"],
      default: "NOT_REQUIRED",
    },
    paymentProofRejectionReason: String,
    
    // For Normal Events - Custom Form Data
    customFormData: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
    
    // Team Info (for team-based events - Advanced Feature)
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
    },
    teamName: String,
    
    // Attendance
    attended: {
      type: Boolean,
      default: false,
    },
    attendanceMarkedAt: Date,
    attendanceMarkedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    
    // Cancellation
    cancellationReason: String,
    cancelledAt: Date,
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
registrationSchema.index({ participantId: 1, eventId: 1 });
registrationSchema.index({ eventId: 1, status: 1 });
registrationSchema.index({ ticketId: 1 });
registrationSchema.index({ status: 1 });

// Compound unique index to prevent duplicate registrations
registrationSchema.index(
  { participantId: 1, eventId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["PENDING", "CONFIRMED", "COMPLETED"] },
    },
  }
);

// Method to generate ticket ID
registrationSchema.statics.generateTicketId = function () {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TKT-${timestamp}-${randomStr}`;
};

// Virtual for checking if registration is active
registrationSchema.virtual("isActive").get(function () {
  return ["CONFIRMED", "PENDING"].includes(this.status);
});

// Ensure virtuals are included in JSON
registrationSchema.set("toJSON", { virtuals: true });
registrationSchema.set("toObject", { virtuals: true });

const Registration = mongoose.model("Registration", registrationSchema);

module.exports = Registration;
