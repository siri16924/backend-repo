const User = require("../models/user");

/**
 * Get all organizers (for participants to browse)
 * GET /api/organizers
 */
const getAllOrganizers = async (req, res, next) => {
  try {
    console.log('👥 [getAllOrganizers] Start');
    const { category, search } = req.query;
    console.log('📝 Query params:', { category, search });
    
    const filter = { role: "ORGANIZER", isActive: true };
    
    // Filter by category if provided
    if (category) {
      filter.category = category;
    }
    
    console.log('🔍 Finding organizers with filter:', filter);
    let organizers = await User.find(filter).select(
      "organizerName category description contactEmail createdAt"
    );
    
    console.log(`✅ Found ${organizers.length} organizers`);
    
    // Search by name if provided
    if (search) {
      const searchLower = search.toLowerCase();
      organizers = organizers.filter((org) =>
        org.organizerName.toLowerCase().includes(searchLower)
      );
      console.log(`🔍 After search filter: ${organizers.length} organizers`);
    }
    
    // Sort by name
    organizers.sort((a, b) =>
      a.organizerName.localeCompare(b.organizerName)
    );
    
    console.log('📤 Sending response with organizers:', organizers.map(o => o.organizerName));
    res.json({
      success: true,
      data: organizers,
    });
  } catch (error) {
    console.error('❌ Error in getAllOrganizers:', error);
    next(error);
  }
};

/**
 * Get organizer details by ID
 * GET /api/organizers/:id
 */
const getOrganizerById = async (req, res, next) => {
  try {
    const organizer = await User.findOne({
      _id: req.params.id,
      role: "ORGANIZER",
      isActive: true,
    }).select("organizerName category description contactEmail createdAt");
    
    if (!organizer) {
      return res.status(404).json({
        success: false,
        message: "Organizer not found",
      });
    }
    
    // TODO: Fetch organizer's events when Event model is ready
    // const events = await Event.find({ organizerId: req.params.id });
    
    res.json({
      success: true,
      data: {
        organizer,
        upcomingEvents: [], // TODO: Add when Event model is ready
        pastEvents: [], // TODO: Add when Event model is ready
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Follow an organizer
 * POST /api/organizers/:id/follow
 */
const followOrganizer = async (req, res, next) => {
  try {
    if (req.user.role !== "PARTICIPANT") {
      return res.status(403).json({
        success: false,
        message: "Only participants can follow organizers",
      });
    }
    
    const organizerId = req.params.id;
    
    // Check if organizer exists and is active
    const organizer = await User.findOne({
      _id: organizerId,
      role: "ORGANIZER",
      isActive: true,
    });
    
    if (!organizer) {
      return res.status(404).json({
        success: false,
        message: "Organizer not found",
      });
    }
    
    // Get current user
    const user = await User.findById(req.user.userId);
    
    // Check if already following
    if (user.followedClubs.includes(organizerId)) {
      return res.status(400).json({
        success: false,
        message: "Already following this organizer",
      });
    }
    
    // Add to followed clubs
    user.followedClubs.push(organizerId);
    await user.save();
    
    res.json({
      success: true,
      message: "Successfully followed organizer",
      data: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Unfollow an organizer
 * DELETE /api/organizers/:id/follow
 */
const unfollowOrganizer = async (req, res, next) => {
  try {
    if (req.user.role !== "PARTICIPANT") {
      return res.status(403).json({
        success: false,
        message: "Only participants can unfollow organizers",
      });
    }
    
    const organizerId = req.params.id;
    
    // Get current user
    const user = await User.findById(req.user.userId);
    
    // Check if following
    if (!user.followedClubs.includes(organizerId)) {
      return res.status(400).json({
        success: false,
        message: "Not following this organizer",
      });
    }
    
    // Remove from followed clubs
    user.followedClubs = user.followedClubs.filter(
      (id) => id.toString() !== organizerId
    );
    await user.save();
    
    res.json({
      success: true,
      message: "Successfully unfollowed organizer",
      data: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user preferences (interests and followed clubs)
 * PUT /api/participants/preferences
 */
const updatePreferences = async (req, res, next) => {
  try {
    if (req.user.role !== "PARTICIPANT") {
      return res.status(403).json({
        success: false,
        message: "Only participants can update preferences",
      });
    }
    
    const { interests, followedClubs } = req.body;
    
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    // Update interests if provided
    if (interests && Array.isArray(interests)) {
      user.interests = interests;
    }
    
    // Update followed clubs if provided
    if (followedClubs && Array.isArray(followedClubs)) {
      // Validate that all IDs are valid organizers
      const validOrganizers = await User.find({
        _id: { $in: followedClubs },
        role: "ORGANIZER",
        isActive: true,
      });
      
      if (validOrganizers.length !== followedClubs.length) {
        return res.status(400).json({
          success: false,
          message: "Some organizer IDs are invalid",
        });
      }
      
      user.followedClubs = followedClubs;
    }
    
    await user.save();
    
    res.json({
      success: true,
      message: "Preferences updated successfully",
      data: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user preferences
 * GET /api/participants/preferences
 */
const getPreferences = async (req, res, next) => {
  try {
    if (req.user.role !== "PARTICIPANT") {
      return res.status(403).json({
        success: false,
        message: "Only participants have preferences",
      });
    }
    
    const user = await User.findById(req.user.userId).populate(
      "followedClubs",
      "organizerName category description"
    );
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    
    res.json({
      success: true,
      data: {
        interests: user.interests || [],
        followedClubs: user.followedClubs || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get participant profile
 * GET /api/participants/profile
 */
const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    
    const user = await User.findById(userId)
      .populate('followedClubs', 'organizerName category')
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
    console.error('Error fetching participant profile:', error);
    next(error);
  }
};

/**
 * Update participant profile
 * PUT /api/participants/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { firstName, lastName, phone, contactNumber, college, interests } = req.body;
    
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }
    
    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.contactNumber = phone;
    if (contactNumber) user.contactNumber = contactNumber;
    if (college) user.college = college;
    if (interests) user.interests = interests;
    
    await user.save();
    
    res.json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    console.error('Error updating participant profile:', error);
    next(error);
  }
};

module.exports = {
  getAllOrganizers,
  getOrganizerById,
  followOrganizer,
  unfollowOrganizer,
  updatePreferences,
  getPreferences,
  getProfile,
  updateProfile,
};
