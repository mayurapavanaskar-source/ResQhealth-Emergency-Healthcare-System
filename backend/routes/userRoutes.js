// routes/userRoutes.js
const express = require("express");
const router = express.Router();
const {
  updateProfile,
  updateLocation,
  getResponders,
  getAllUsers,
  toggleUserStatus,
} = require("../controllers/userController");
const { protect, authorize } = require("../middleware/auth");

router.put("/profile", protect, updateProfile);
router.put("/location", protect, updateLocation);
router.get("/responders", protect, getResponders);

// Admin-only routes
router.get("/", protect, authorize("admin"), getAllUsers);
router.put("/:id/status", protect, authorize("admin"), toggleUserStatus);

module.exports = router;
