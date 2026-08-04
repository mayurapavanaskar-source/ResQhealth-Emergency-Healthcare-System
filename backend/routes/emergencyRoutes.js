// routes/emergencyRoutes.js
const express = require("express");
const router = express.Router();
const {
  createEmergency,
  getEmergencies,
  getEmergencyById,
  acceptEmergency,
  updateEmergencyStatus,
  getHistory,
} = require("../controllers/emergencyController");
const { protect, authorize } = require("../middleware/auth");

router.post("/", protect, authorize("patient"), createEmergency);
router.get("/", protect, getEmergencies);
router.get("/history/all", protect, getHistory);
router.get("/:id", protect, getEmergencyById);
router.put("/:id/accept", protect, authorize("hospital", "volunteer"), acceptEmergency);
router.put("/:id/status", protect, updateEmergencyStatus);

module.exports = router;
