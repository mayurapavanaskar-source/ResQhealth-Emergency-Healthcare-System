// controllers/userController.js
const User = require("../models/User");

// @desc    Update logged-in user's own profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      "name",
      "phone",
      "address",
      "bloodGroup",
      "emergencyContacts",
      "hospitalName",
      "registrationNumber",
      "specialties",
      "skills",
      "availability",
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update logged-in user's live location (used by hospitals/volunteers/patients)
// @route   PUT /api/users/location
// @access  Private
const updateLocation = async (req, res, next) => {
  try {
    const { lat, lng } = req.body;
    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ message: "lat and lng are required" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        location: {
          type: "Point",
          coordinates: [lng, lat],
          updatedAt: new Date(),
        },
      },
      { new: true }
    );

    // Broadcast the updated location to anyone tracking this user (e.g. patient
    // watching a volunteer/hospital en route). io is attached to req in server.js
    const io = req.app.get("io");
    io.emit("user:locationUpdate", {
      userId: user._id,
      role: user.role,
      location: user.location,
    });

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all hospitals & volunteers (used to show responders on map)
// @route   GET /api/users/responders
// @access  Private
const getResponders = async (req, res, next) => {
  try {
    const responders = await User.find({
      role: { $in: ["hospital", "volunteer"] },
      isActive: true,
    }).select("name role phone location hospitalName availability");

    res.json({ responders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (admin only)
// @route   GET /api/users
// @access  Private/Admin
const getAllUsers = async (req, res, next) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ users, count: users.length });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate/deactivate a user (admin only)
// @route   PUT /api/users/:id/status
// @access  Private/Admin
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isActive = !user.isActive;
    await user.save();

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateProfile,
  updateLocation,
  getResponders,
  getAllUsers,
  toggleUserStatus,
};
