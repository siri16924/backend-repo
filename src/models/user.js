const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["PARTICIPANT", "ORGANIZER", "ADMIN"],
      required: true,
      immutable: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // Don't include password in queries by default
    },
    // Participant-specific fields
    firstName: {
      type: String,
      required: function () {
        return this.role === "PARTICIPANT";
      },
    },
    lastName: {
      type: String,
      required: function () {
        return this.role === "PARTICIPANT";
      },
    },
    contactNumber: {
      type: String,
      required: function () {
        return this.role === "PARTICIPANT";
      },
    },
    participantType: {
      type: String,
      enum: ["IIIT", "NON_IIIT"],
      required: function () {
        return this.role === "PARTICIPANT";
      },
    },
    college: String,
    interests: [String],
    followedClubs: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    
    // Organizer-specific fields
    organizerName: {
      type: String,
      required: function () {
        return this.role === "ORGANIZER";
      },
    },
    category: {
      type: String,
      enum: ["CLUB", "COUNCIL", "FEST"],
      required: function () {
        return this.role === "ORGANIZER";
      },
    },
    description: String,
    contactEmail: String,
    contactPhone: String,
    discordWebhook: String,
    
    // Account status
    isActive: {
      type: Boolean,
      default: true,
    },
    
    // Password reset
    resetPasswordToken: String,
    resetPasswordExpires: Date,
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
/*userSchema.pre("save", async function (next) {
  if (!this.isModified("passwordHash")) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error);
  }
});*/

userSchema.pre("save", async function () {
  if (!this.isModified("passwordHash")) return;

  const bcrypt = require("bcrypt");
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
});

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.passwordHash);
  } catch (error) {
    throw new Error("Password comparison failed");
  }
};

// Method to get safe user object (without sensitive data)
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  delete obj.__v;
  return obj;
};

const User = mongoose.model("User", userSchema);

module.exports = User;
