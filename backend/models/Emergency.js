// models/Emergency.js
// Represents a single emergency request raised by a patient.

const mongoose = require("mongoose");

const geoPointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const emergencySchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["accident", "heart_attack", "burn", "pregnancy", "breathing", "other"],
      required: true,
    },
    description: { type: String, default: "", trim: true },

    location: { type: geoPointSchema, required: true },
    address: { type: String, default: "" }, // human readable, optional

    // Overall lifecycle status shown to the patient
    status: {
      type: String,
      enum: [
        "pending", // just created, searching for help
        "volunteer_accepted", // a volunteer accepted
        "hospital_notified", // a hospital has been notified / accepted
        "help_on_way",
        "patient_picked_up", // volunteer/hospital is en route
        "completed", // resolved
        "cancelled", // cancelled by patient or admin
      ],
      default: "pending",
    },

    acceptedByVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    acceptedByHospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    statusHistory: {
      type: [statusHistorySchema],
      default: () => [{ status: "pending", note: "Emergency request created" }],
    },
  },
  { timestamps: true }
);

emergencySchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Emergency", emergencySchema);
