const User = require("../models/user");
const crypto = require("crypto");

/**
 * Create a new organizer account
 * POST /api/admin/organizers
 */
const createOrganizer = async (req, res, next) => {
  try {
    const {
      email,
      password,
      organizerName,
      category,
      description,
      contactEmail,
      contactPhone,
    } = req.body;
    
    // Validate required fields
    if (!email || !organizerName || !category) {
      return res.status(400).json({
        success: false,
        message: "Please provide email, organizer name, and category",
      });
    }
    
    // Check if organizer already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User with this email already exists",
      });
    }
    
    // Use provided password or generate random one
    const organizerPassword = password || crypto.randomBytes(8).toString("hex");
    
    // Validate password length if provided
    if (password && password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }
    
    // Create organizer account
    const organizer = new User({
      role: "ORGANIZER",
      email: email.toLowerCase(),
      passwordHash: organizerPassword, // This will be hashed by pre-save hook
      organizerName,
      category,
      description,
      contactEmail: contactEmail || email,
      contactPhone,
      isActive: true, // Explicitly set organizers as active by default
    });
    
    await organizer.save();
    
    res.status(201).json({
      success: true,
      message: "Organizer account created successfully",
      data: {
        organizer: organizer.toSafeObject(),
        credentials: {
          email: organizer.email,
          password: password ? "Password set as provided" : organizerPassword, // Return generated password only if auto-generated
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all organizers
 * GET /api/admin/organizers
 */
const getOrganizers = async (req, res, next) => {
  try {
    const organizers = await User.find({ role: "ORGANIZER" }).select(
      "-passwordHash"
    );
    
    res.json({
      success: true,
      data: organizers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get organizer by ID
 * GET /api/admin/organizers/:id
 */
const getOrganizerById = async (req, res, next) => {
  try {
    const organizer = await User.findOne({
      _id: req.params.id,
      role: "ORGANIZER",
    });
    
    if (!organizer) {
      return res.status(404).json({
        success: false,
        message: "Organizer not found",
      });
    }
    
    res.json({
      success: true,
      data: organizer.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update organizer status (enable/disable)
 * PATCH /api/admin/organizers/:id/status
 */
const updateOrganizerStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide isActive status (true/false)",
      });
    }
    
    const organizer = await User.findOne({
      _id: req.params.id,
      role: "ORGANIZER",
    });
    
    if (!organizer) {
      return res.status(404).json({
        success: false,
        message: "Organizer not found",
      });
    }
    
    organizer.isActive = isActive;
    await organizer.save();
    
    res.json({
      success: true,
      message: `Organizer ${isActive ? "enabled" : "disabled"} successfully`,
      data: organizer.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete organizer account
 * DELETE /api/admin/organizers/:id
 */
const deleteOrganizer = async (req, res, next) => {
  try {
    const organizer = await User.findOne({
      _id: req.params.id,
      role: "ORGANIZER",
    });
    
    if (!organizer) {
      return res.status(404).json({
        success: false,
        message: "Organizer not found",
      });
    }
    
    await User.deleteOne({ _id: req.params.id });
    
    res.json({
      success: true,
      message: "Organizer deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all users (for admin dashboard)
 * GET /api/admin/users
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, isActive } = req.query;
    
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === "true";
    
    const users = await User.find(filter).select("-passwordHash");
    
    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get dashboard statistics
 * GET /api/admin/stats
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const totalParticipants = await User.countDocuments({
      role: "PARTICIPANT",
    });
    const totalOrganizers = await User.countDocuments({ role: "ORGANIZER" });
    const activeOrganizers = await User.countDocuments({
      role: "ORGANIZER",
      isActive: true,
    });
    const inactiveOrganizers = await User.countDocuments({
      role: "ORGANIZER",
      isActive: false,
    });
    
    res.json({
      success: true,
      data: {
        totalParticipants,
        totalOrganizers,
        activeOrganizers,
        inactiveOrganizers,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user account (Participant or Organizer, not Admin)
 * DELETE /api/admin/users/:id
 */
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    // Prevent deletion of admin users
    if (user.role === "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Cannot delete admin users",
      });
    }
    
    await User.deleteOne({ _id: req.params.id });
    
    res.json({
      success: true,
      message: `${user.role} deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user status (enable/disable)
 * PATCH /api/admin/users/:id/status
 */
const updateUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide isActive status (true/false)",
      });
    }
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    // Prevent disabling admin users
    if (user.role === "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Cannot disable admin users",
      });
    }
    
    user.isActive = isActive;
    await user.save();
    
    res.json({
      success: true,
      message: `User ${isActive ? "enabled" : "disabled"} successfully`,
      data: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin reset user password
 * POST /api/admin/users/:id/reset-password
 */
const adminResetUserPassword = async (req, res, next) => {
  try {
    console.log('🔐 [adminResetUserPassword] Admin resetting password for user:', req.params.id);
    const { id } = req.params;
    const { newPassword } = req.body;

    // Validate new password
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long",
      });
    }

    // Find user
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Prevent resetting other admin passwords
    if (user.role === "ADMIN" && user._id.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: "Cannot reset password for other admins",
      });
    }

    console.log(`✅ [adminResetUserPassword] Resetting password for ${user.email}`);

    // Set new password (will be hashed by pre-save hook)
    user.password = newPassword;
    
    // Clear any existing reset tokens
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    
    await user.save();

    console.log(`🎉 [adminResetUserPassword] Password reset successfully for ${user.email}`);

    res.status(200).json({
      success: true,
      message: "Password reset successfully",
      data: {
        userId: user._id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('💥 [adminResetUserPassword] Error:', error);
    next(error);
  }
};

module.exports = {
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
};
