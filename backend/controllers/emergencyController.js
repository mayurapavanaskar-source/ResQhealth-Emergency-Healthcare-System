// controllers/emergencyController.js
const Emergency = require("../models/Emergency");
const User = require("../models/User");

// Helper to populate the fields the frontend needs for display
const POPULATE_FIELDS =
  "name email phone bloodGroup address emergencyContacts hospitalName";
  // Automatically find the nearest active hospital
const findNearestHospital = async (coordinates) => {
  return await User.findOne({
    role: "hospital",
    isActive: true,
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates,
        },
      },
    },
  });
};
const findNearbyVolunteers = async (coordinates, maxDistance = 10000) => {
  const volunteers = await User.find({
    role: "volunteer",
    isActive: true,
    availability: true,

    // Ignore users that do not yet have a real location
    "location.coordinates": { $ne: [0, 0] },

    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates,
        },
        $maxDistance: maxDistance,
      },
    },
  }).select("_id name phone location availability");

  return volunteers;
};

// @desc    Create a new emergency request
// @route   POST /api/emergency
// @access  Private/Patient
const createEmergency = async (req, res, next) => {
  try {
    if (req.user.role !== "patient") {
      return res.status(403).json({ message: "Only patients can raise emergency requests" });
    }

    const { type, lat, lng, description, address } = req.body;

    if (!type || lat === undefined || lng === undefined) {
      return res.status(400).json({ message: "type, lat and lng are required" });
    }

    const emergency = await Emergency.create({
      patient: req.user._id,
      type,
      description,
      address,
      location: { type: "Point", coordinates: [lng, lat] },
    });

    const populated = await emergency.populate("patient", POPULATE_FIELDS);

    // Broadcast to all hospitals & volunteers listening in real time
    const io = req.app.get("io");

// Find available volunteers within 10 km of the patient
const nearbyVolunteers = await findNearbyVolunteers(
  emergency.location.coordinates,
  10000
);

console.log(
  `Found ${nearbyVolunteers.length} available volunteer(s) within 10 km`
);

// Send the SOS only to those volunteers
nearbyVolunteers.forEach((volunteer) => {
  io.to(`responder:${volunteer._id}`).emit(
    "emergency:new",
    populated
  );
});

    res.status(201).json({ emergency: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Get emergencies (filtered by role)
//          - patient: only their own requests
//          - hospital/volunteer: all active (pending/in-progress) requests
//          - admin: everything
// @route   GET /api/emergency
// @access  Private
const getEmergencies = async (req, res, next) => {
  try {
    let filter = {};

    // =========================
    // PATIENT
    // =========================
    if (req.user.role === "patient") {
      filter.patient = req.user._id;
    }

    // =========================
    // VOLUNTEER
    // =========================
    else if (req.user.role === "volunteer") {
      const volunteer = await User.findById(req.user._id);

      if (
        !volunteer?.location?.coordinates ||
        volunteer.location.coordinates.length !== 2 ||
        (volunteer.location.coordinates[0] === 0 &&
          volunteer.location.coordinates[1] === 0)
      ) {
        return res.json({
          emergencies: [],
          count: 0,
          message: "Share your location to see nearby emergencies",
        });
      }

      const [volunteerLng, volunteerLat] =
        volunteer.location.coordinates;

      const statusFilter = req.query.status
        ? req.query.status
        : { $nin: ["completed", "cancelled"] };

      const emergencies = await Emergency.find({
        status: statusFilter,

        location: {
          $near: {
            $geometry: {
              type: "Point",
              coordinates: [volunteerLng, volunteerLat],
            },

            // 10 km
            $maxDistance: 10000,
          },
        },
      })
        .populate("patient", POPULATE_FIELDS)
        .populate(
          "acceptedByVolunteer",
          "name phone location"
        )
        .populate(
          "acceptedByHospital",
          "name hospitalName phone location"
        );

      return res.json({
        emergencies,
        count: emergencies.length,
      });
    }

    // =========================
    // HOSPITAL
    // =========================
    else if (req.user.role === "hospital") {
  // Hospitals should only see emergencies
  // that have been specifically assigned to them
  filter = {
    acceptedByHospital: req.user._id,
  };

  if (req.query.status) {
    filter.status = req.query.status;
  } else {
    filter.status = {
      $nin: ["completed", "cancelled"],
    };
  }
}

    // =========================
    // ADMIN
    // =========================
    else if (req.user.role === "admin") {
      if (req.query.status) {
        filter.status = req.query.status;
      }
    }

    const emergencies = await Emergency.find(filter)
      .populate("patient", POPULATE_FIELDS)
      .populate(
        "acceptedByVolunteer",
        "name phone location"
      )
      .populate(
        "acceptedByHospital",
        "name hospitalName phone location"
      )
      .sort({ createdAt: -1 });

    res.json({
      emergencies,
      count: emergencies.length,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single emergency by ID
// @route   GET /api/emergency/:id
// @access  Private
const getEmergencyById = async (req, res, next) => {
  try {
    const emergency = await Emergency.findById(req.params.id)
      .populate("patient", POPULATE_FIELDS)
      .populate("acceptedByVolunteer", "name phone location")
      .populate("acceptedByHospital", "name hospitalName phone location");

    if (!emergency) return res.status(404).json({ message: "Emergency not found" });

    // Patients can only view their own requests
    if (
      req.user.role === "patient" &&
      emergency.patient._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Not authorized to view this request" });
    }

    res.json({ emergency });
  } catch (error) {
    next(error);
  }
};

// @desc    Volunteer or hospital accepts an emergency request
// @route   PUT /api/emergency/:id/accept
// @access  Private/Hospital,Volunteer
const acceptEmergency = async (req, res, next) => {
  try {
    let emergency;

    // =====================================================
    // VOLUNTEER ACCEPTANCE
    // =====================================================
    if (req.user.role === "volunteer") {

      // Check volunteer exists and is available
      const volunteer = await User.findOne({
        _id: req.user._id,
        availability: true,
        isActive: true,
      });

      if (!volunteer) {
        return res.status(400).json({
          message: "You are already handling another emergency or are unavailable",
        });
      }

      /*
       * Atomically claim the emergency.
       *
       * MongoDB will update the emergency ONLY if:
       * - it has not already been accepted by a volunteer
       * - it is not completed
       * - it is not cancelled
       *
       * Therefore, if two volunteers click Accept simultaneously,
       * only one can successfully claim it.
       */
      emergency = await Emergency.findOneAndUpdate(
        {
          _id: req.params.id,
          acceptedByVolunteer: null,
          status: { $nin: ["completed", "cancelled"] },
        },
        {
          $set: {
            acceptedByVolunteer: req.user._id,
            status: "volunteer_accepted",
          },

          $push: {
            statusHistory: {
              status: "volunteer_accepted",
              note: `Volunteer ${req.user.name} accepted the request`,
            },
          },
        },
        {
          new: true,
        }
      );

      // Another volunteer may have accepted it first
      if (!emergency) {
        return res.status(409).json({
          message: "This emergency was already accepted by another volunteer",
        });
      }

      // Volunteer is now busy
      volunteer.availability = false;
      await volunteer.save();

      // =====================================================
      // FIND AND ASSIGN NEAREST HOSPITAL
      // =====================================================

      const nearestHospital = await findNearestHospital(
        emergency.location.coordinates
      );

      if (nearestHospital) {
        emergency.acceptedByHospital = nearestHospital._id;
        emergency.status = "hospital_notified";

        emergency.statusHistory.push({
          status: "hospital_notified",
          note: `Nearest hospital assigned automatically (${
            nearestHospital.hospitalName || nearestHospital.name
          })`,
        });

        await emergency.save();

        // Notify only the selected hospital
        const io = req.app.get("io");

        io.to(`responder:${nearestHospital._id}`).emit(
          "hospital:newEmergency",
          emergency
        );
      }
    }

    // =====================================================
    // HOSPITAL MANUAL ACCEPTANCE
    // =====================================================
else if (req.user.role === "hospital") {
  return res.status(403).json({
    message:
      "Hospitals are assigned automatically after a volunteer accepts the emergency",
  });
}

    // =====================================================
    // INVALID ROLE
    // =====================================================
    else {
      return res.status(403).json({
        message: "Only hospitals or volunteers can accept requests",
      });
    }

    // =====================================================
    // POPULATE RESPONSE
    // =====================================================

    const populated = await emergency.populate([
      {
        path: "patient",
        select: POPULATE_FIELDS,
      },
      {
        path: "acceptedByVolunteer",
        select: "name phone location",
      },
      {
        path: "acceptedByHospital",
        select: "name hospitalName phone location",
      },
    ]);

    const io = req.app.get("io");

    // Notify patient
    io.to(`patient:${emergency.patient._id}`).emit(
      "emergency:statusUpdate",
      populated
    );

    // Tell responder dashboards that this emergency changed
    io.to("responders").emit(
      "emergency:updated",
      populated
    );

    res.json({
      emergency: populated,
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Update the status of an emergency (e.g. mark "help_on_way" or "completed")
// @route   PUT /api/emergency/:id/status
// @access  Private/Hospital,Volunteer,Admin
const updateEmergencyStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
   const validStatuses = [
  "help_on_way",
  "patient_picked_up",
  "completed",
  "cancelled",
];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `status must be one of: ${validStatuses.join(", ")}` });
    }

    const emergency = await Emergency.findById(req.params.id);
    if (!emergency) return res.status(404).json({ message: "Emergency not found" });

    // Only the accepting hospital/volunteer, the patient (cancel only), or admin can update
    const isAssignedResponder =
      (emergency.acceptedByVolunteer && emergency.acceptedByVolunteer.toString() === req.user._id.toString()) ||
      (emergency.acceptedByHospital && emergency.acceptedByHospital.toString() === req.user._id.toString());
    const isOwnerPatient = emergency.patient.toString() === req.user._id.toString();

    if (req.user.role === "admin" || isAssignedResponder || (isOwnerPatient && status === "cancelled")) {
      emergency.status = status;
emergency.statusHistory.push({ status, note: note || "" });
await emergency.save();

// Make the assigned volunteer available again
// when the emergency is completed or cancelled
if (
  (status === "completed" || status === "cancelled") &&
  emergency.acceptedByVolunteer
) {
  await User.findByIdAndUpdate(
    emergency.acceptedByVolunteer,
    { availability: true }
  );
}

} else {
      return res.status(403).json({ message: "Not authorized to update this request" });
    }

    const populated = await emergency.populate([
      { path: "patient", select: POPULATE_FIELDS },
      { path: "acceptedByVolunteer", select: "name phone location" },
      { path: "acceptedByHospital", select: "name hospitalName phone location" },
    ]);

    const io = req.app.get("io");
    io.to(`patient:${emergency.patient}`).emit("emergency:statusUpdate", populated);
    io.to("responders").emit("emergency:updated", populated);

    res.json({ emergency: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Get full emergency history (admin) or own history (patient)
// @route   GET /api/emergency/history/all
// @access  Private
const getHistory = async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { patient: req.user._id };
    const emergencies = await Emergency.find(filter)
      .populate("patient", POPULATE_FIELDS)
      .populate("acceptedByVolunteer", "name phone")
      .populate("acceptedByHospital", "name hospitalName phone")
      .sort({ createdAt: -1 });

    res.json({ emergencies, count: emergencies.length });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEmergency,
  getEmergencies,
  getEmergencyById,
  acceptEmergency,
  updateEmergencyStatus,
  getHistory,
};
