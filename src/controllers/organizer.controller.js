const User = require("../models/user");

/**
 * Get organizer profile
 * GET /api/organizers/profile
 */
const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    
    const user = await User.findById(userId)
      .select('-passwordHash -resetPasswordToken -resetPasswordExpires');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }
    
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Error fetching organizer profile:', error);
    next(error);
  }
};

/**
 * Update organizer profile
 * PUT /api/organizers/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { organizerName, category, description, contactEmail, contactPhone, discordWebhook } = req.body;
    
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }
    
    // Update fields
    if (organizerName) user.organizerName = organizerName;
    if (category) user.category = category;
    if (description) user.description = description;
    if (contactEmail) user.contactEmail = contactEmail;
    if (contactPhone) user.contactPhone = contactPhone;
    if (discordWebhook) user.discordWebhook = discordWebhook;
    
    await user.save();
    
    res.json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    console.error('Error updating organizer profile:', error);
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
