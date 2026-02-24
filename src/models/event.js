const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    // Basic Information
    eventName: {
      type: String,
      required: true,
      trim: true,
    },
    eventDescription: {
      type: String,
      required: true,
    },
    eventType: {
      type: String,
      enum: ["NORMAL", "MERCHANDISE"],
      required: true,
    },
    
    // Organizer
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    
    // Dates
    registrationDeadline: {
      type: Date,
      required: true,
    },
    eventStartDate: {
      type: Date,
      required: true,
    },
    eventEndDate: {
      type: Date,
      required: true,
    },
    
    // Venue
    eventVenue: {
      type: String,
      trim: true,
    },
    
    // Image/Media
    imageUrl: {
      type: String,
      trim: true,
    },
    
    // Registration
    eligibility: {
      type: String,
      enum: ["IIIT_ONLY", "NON_IIIT_ONLY", "ALL"],
      default: "ALL",
    },
    registrationLimit: {
      type: Number,
      required: true,
      min: 1,
    },
    registrationFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    
    // Tags
    eventTags: [String],
    
    // Status
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ONGOING", "COMPLETED", "CLOSED"],
      default: "DRAFT",
    },
    
    // Registration tracking
    currentRegistrations: {
      type: Number,
      default: 0,
    },
    
    // Event Type Specific Fields
    
    // For NORMAL events - Custom Form
    customForm: {
      fields: [
        {
          fieldName: String,
          fieldType: {
            type: String,
            enum: ["TEXT", "EMAIL", "NUMBER", "DROPDOWN", "CHECKBOX", "FILE", "TEXTAREA"],
          },
          isRequired: Boolean,
          options: [String], // For dropdown
          order: Number,
        },
      ],
      isLocked: {
        type: Boolean,
        default: false,
      },
    },
    
    // For MERCHANDISE events
    merchandise: {
      itemDetails: {
        sizes: [String], // e.g., ["S", "M", "L", "XL"]
        colors: [String], // e.g., ["Red", "Blue", "Black"]
        variants: [String], // Any other variants
      },
      stockQuantity: {
        type: Number,
        min: 0,
      },
      purchaseLimitPerParticipant: {
        type: Number,
        default: 1,
        min: 1,
      },
    },
    
    // Analytics
    analytics: {
      totalRevenue: {
        type: Number,
        default: 0,
      },
      totalAttendance: {
        type: Number,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
eventSchema.index({ organizerId: 1, status: 1 });
eventSchema.index({ eventStartDate: 1, status: 1 });
eventSchema.index({ eventTags: 1 });
eventSchema.index({ eventType: 1, status: 1 });

// Virtual for checking if registration is open
eventSchema.virtual("isRegistrationOpen").get(function () {
  const now = new Date();
  return (
    this.status === "PUBLISHED" &&
    this.registrationDeadline > now &&
    this.currentRegistrations < this.registrationLimit
  );
});

// Virtual for checking if event is full
eventSchema.virtual("isFull").get(function () {
  return this.currentRegistrations >= this.registrationLimit;
});

// Method to check if user can register
eventSchema.methods.canRegister = function (participantType) {
  // Check eligibility
  if (this.eligibility === "IIIT_ONLY" && participantType !== "IIIT") {
    return { allowed: false, reason: "This event is for IIIT students only" };
  }
  if (this.eligibility === "NON_IIIT_ONLY" && participantType === "IIIT") {
    return { allowed: false, reason: "This event is for non-IIIT participants only" };
  }
  
  // Check if registration is open
  if (!this.isRegistrationOpen) {
    if (this.status !== "PUBLISHED") {
      return { allowed: false, reason: "Event is not published yet" };
    }
    if (new Date() > this.registrationDeadline) {
      return { allowed: false, reason: "Registration deadline has passed" };
    }
    if (this.isFull) {
      return { allowed: false, reason: "Registration limit reached" };
    }
  }
  
  return { allowed: true };
};

// Ensure virtuals are included in JSON
eventSchema.set("toJSON", { virtuals: true });
eventSchema.set("toObject", { virtuals: true });

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
