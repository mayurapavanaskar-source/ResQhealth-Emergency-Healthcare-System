// models/User.js
// Single User model shared across all roles (patient, hospital, volunteer, admin).
// Role-specific fields are simply left empty for roles that don't use them —
// this keeps the schema simple, which is fine for a college-scale project.

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    relation: { type: String, trim: true },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: {
      // [longitude, latitude] - GeoJSON order (required for geospatial queries)
      type: [Number],
      default: [0, 0],
    },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: ["patient", "hospital", "volunteer", "admin"],
      required: true,
      default: "patient",
    },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },

    // Patient-specific
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""],
      default: "",
    },
    emergencyContacts: [emergencyContactSchema],

    // Hospital-specific
    hospitalName: { type: String, trim: true },
    registrationNumber: { type: String, trim: true },
    specialties: [{ type: String, trim: true }],

    // Volunteer-specific
    skills: [{ type: String, trim: true }], // e.g. "First Aid", "Driving", "CPR"
    availability: { type: Boolean, default: true },

    // Live location shared by hospitals/volunteers (and patients during an SOS)
    location: locationSchema,

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Geospatial index to allow "find nearby hospitals/volunteers" queries later
userSchema.index({ location: "2dsphere" });

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance method to compare passwords during login
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Never send password hash back in API responses
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
