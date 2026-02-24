const User = require("../models/user");
const { generateToken } = require("../utils/token");
const bcrypt = require("bcrypt");

/**
 * Register a new participant
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      contactNumber,
      college,
      interests,
    } = req.body;
    
    // Validate required fields
    if (!email || !password || !firstName || !lastName || !contactNumber) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }
    
    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }
    
    // Determine participant type based on email domain
    const participantType = email.toLowerCase().endsWith("@iiit.ac.in")
      ? "IIIT"
      : "NON_IIIT";
    
    // For IIIT participants, enforce IIIT email validation
    if (participantType === "IIIT" && !email.toLowerCase().endsWith("@iiit.ac.in")) {
      return res.status(400).json({
        success: false,
        message: "IIIT participants must register with IIIT email (@iiit.ac.in)",
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User with this email already exists",
      });
    }
    
    // Create new user
    const user = new User({
      role: "PARTICIPANT",
      email: email.toLowerCase(),
      passwordHash: password, // Will be hashed by pre-save hook
      firstName,
      lastName,
      contactNumber,
      participantType,
      college,
      interests: interests || [],
      followedClubs: [],
    });
    
    await user.save();
    
    // Generate token
    const token = generateToken({
      userId: user._id,
      email: user.email,
      role: user.role,
    });
    
    // Return user data without sensitive info
    res.status(201).json({
      success: true,
      message: "Registration successful",
      data: {
        token,
        user: user.toSafeObject(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login user (all roles)
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }
    
    // Find user with password field
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+passwordHash"
    );
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    
    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account has been disabled. Please contact admin.",
      });
    }
    
    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    
    // Generate token
    const token = generateToken({
      userId: user._id,
      email: user.email,
      role: user.role,
    });
    
    // Return user data
    res.json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: user.toSafeObject(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user profile
 * GET /api/auth/me
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).populate(
      "followedClubs",
      "organizerName email"
    );
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    res.json({
      success: true,
      data: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user profile
 * PUT /api/auth/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    // Fields that can be updated based on role
    if (user.role === "PARTICIPANT") {
      const {
        firstName,
        lastName,
        contactNumber,
        college,
        interests,
        followedClubs,
      } = req.body;
      
      if (firstName) user.firstName = firstName;
      if (lastName) user.lastName = lastName;
      if (contactNumber) user.contactNumber = contactNumber;
      if (college) user.college = college;
      if (interests) user.interests = interests;
      if (followedClubs) user.followedClubs = followedClubs;
    } else if (user.role === "ORGANIZER") {
      const {
        organizerName,
        category,
        description,
        contactEmail,
        contactPhone,
        discordWebhook,
      } = req.body;
      
      if (organizerName) user.organizerName = organizerName;
      if (category) user.category = category;
      if (description) user.description = description;
      if (contactEmail) user.contactEmail = contactEmail;
      if (contactPhone) user.contactPhone = contactPhone;
      if (discordWebhook) user.discordWebhook = discordWebhook;
    }
    
    await user.save();
    
    res.json({
      success: true,
      message: "Profile updated successfully",
      data: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change password
 * POST /api/auth/change-password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide current and new password",
      });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long",
      });
    }
    
    // Get user with password
    const user = await User.findById(req.user.userId).select("+passwordHash");
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }
    
    // Update password
    user.passwordHash = newPassword; // Will be hashed by pre-save hook
    await user.save();
    
    res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Logout (client-side token removal, but endpoint for consistency)
 * POST /api/auth/logout
 */
const logout = async (req, res) => {
  res.json({
    success: true,
    message: "Logout successful. Please remove token from client.",
  });
};

/**
 * Request password reset
 * POST /api/auth/forgot-password
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide email",
      });
    }
    
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      // Don't reveal if user exists or not (security best practice)
      return res.json({
        success: true,
        message: "If an account with that email exists, a password reset link has been sent.",
      });
    }
    
    // Generate reset token (random 32 character string)
    const crypto = require("crypto");
    const resetToken = crypto.randomBytes(32).toString("hex");
    
    // Hash the token before saving to database
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    
    // Save hashed token and expiry (1 hour from now)
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();
    
    // In production, send email with reset link
    // For now, return the token in response (for testing)
    const resetUrl = `http://localhost:3000/reset-password/${resetToken}`;
    
    // TODO: Send email with resetUrl
    console.log("Password reset URL:", resetUrl);
    
    res.json({
      success: true,
      message: "If an account with that email exists, a password reset link has been sent.",
      // Remove this in production - only for testing
      resetToken: resetToken,
      resetUrl: resetUrl,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset password with token
 * POST /api/auth/reset-password/:token
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({
        success: false,
        message: "Please provide new password",
      });
    }
    
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }
    
    // Hash the token to compare with database
    const crypto = require("crypto");
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    
    // Find user with valid token
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Password reset token is invalid or has expired",
      });
    }
    
    // Update password
    user.passwordHash = password; // Will be hashed by pre-save hook
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    
    res.json({
      success: true,
      message: "Password has been reset successfully. You can now login with your new password.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  logout,
  forgotPassword,
  resetPassword,
};
