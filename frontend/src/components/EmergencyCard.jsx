// src/components/EmergencyCard.jsx
// Displays a single emergency request as a card - used in hospital/volunteer/admin dashboards.

import "../styles/emergencyCard.css";

const TYPE_LABELS = {
  accident: "🚗 Accident",
  heart_attack: "❤️ Heart Attack",
  burn: "🔥 Burn Injury",
  pregnancy: "🤰 Pregnancy",
  breathing: "🫁 Breathing Difficulty",
  other: "⚠️ Other Emergency",
};

const STATUS_BADGE = {
  pending: { text: "Searching for Help", cls: "badge-pending" },
  volunteer_accepted: { text: "Volunteer Accepted", cls: "badge-progress" },
  hospital_notified: { text: "Hospital Notified", cls: "badge-progress" },
  help_on_way: { text: "Help on the Way", cls: "badge-progress" },
  patient_picked_up: { text: "Patient Picked Up", cls: "badge-progress" },
  completed: { text: "Completed", cls: "badge-done" },
  cancelled: { text: "Cancelled", cls: "badge-cancelled" },
};

const EmergencyCard = ({ emergency, role, onAccept, onUpdateStatus, actionLoading }) => {
  const badge = STATUS_BADGE[emergency.status] || STATUS_BADGE.pending;
  const patient = emergency.patient || {};
  const timeAgo = new Date(emergency.createdAt).toLocaleString();
  const navigateToPatient = () => {
  const coordinates = emergency.location?.coordinates;

  if (!coordinates || coordinates.length < 2) {
    alert("Patient location is not available.");
    return;
  }

  const [lng, lat] = coordinates;

  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    (lat === 0 && lng === 0)
  ) {
    alert("Patient location is invalid.");
    return;
  }

  const mapsUrl =
    `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  window.open(mapsUrl, "_blank", "noopener,noreferrer");
};
  const navigateToHospital = () => {
  const coordinates =
    emergency.acceptedByHospital?.location?.coordinates;

  if (!coordinates || coordinates.length < 2) {
    alert("Hospital location is not available.");
    return;
  }

  const [lng, lat] = coordinates;

  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    (lat === 0 && lng === 0)
  ) {
    alert("Hospital location is invalid.");
    return;
  }

  const mapsUrl =
    `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  window.open(mapsUrl, "_blank", "noopener,noreferrer");
};

  const canAcceptAsVolunteer = role === "volunteer" && !emergency.acceptedByVolunteer;
  const isMineVolunteer =
    role === "volunteer" && emergency.acceptedByVolunteer && emergency.acceptedByVolunteer._id;
  const isMineHospital =
    role === "hospital" && emergency.acceptedByHospital && emergency.acceptedByHospital._id;

  return (
    <div className="ecard card">
      <div className="ecard-top">
        <span className="ecard-type">{TYPE_LABELS[emergency.type] || emergency.type}</span>
        <span className={`badge ${badge.cls}`}>{badge.text}</span>
      </div>

      <div className="ecard-body">
        <p className="ecard-patient">{patient.name || "Unknown Patient"}</p>
        <p className="text-muted">
          {patient.bloodGroup && <>Blood Group: <strong>{patient.bloodGroup}</strong> · </>}
          {patient.phone && <>📞 {patient.phone}</>}
        </p>
        {emergency.description && <p className="text-muted">"{emergency.description}"</p>}
        <p className="text-muted">🕒 {timeAgo}</p>
        {role === "volunteer" &&
  emergency.acceptedByVolunteer &&
  emergency.status !== "patient_picked_up" &&
  emergency.status !== "completed" && (
  <button
    type="button"
    className="btn btn-primary btn-sm"
    onClick={navigateToPatient}
  >
    📍 Navigate to Patient
  </button>
)}
        {/* Automatically assigned nearest hospital */}
{role === "volunteer" && emergency.acceptedByHospital && (
  <div className="assigned-hospital">
    <h4>🏥 Assigned Hospital</h4>

    <p>
      <strong>
        {emergency.acceptedByHospital.hospitalName ||
          emergency.acceptedByHospital.name}
      </strong>
    </p>

    {emergency.acceptedByHospital.phone && (
      <p className="text-muted">
        📞 {emergency.acceptedByHospital.phone}
      </p>
    )}

    {emergency.acceptedByHospital.location?.coordinates && (
      <p className="text-muted">
        📍 Hospital location available
      </p>
    )}
    {emergency.acceptedByHospital.location?.coordinates &&
  (emergency.status === "patient_picked_up" ||
    emergency.status === "completed") && (
    <button
      type="button"
      className="btn btn-outline btn-sm"
      onClick={navigateToHospital}
    >
      🧭 Navigate to Hospital
    </button>
)}
  </div>
)}
      </div>

      {(role === "hospital" || role === "volunteer") && (
        <div className="ecard-actions">
          {canAcceptAsVolunteer && (
            <button
              className="btn btn-primary btn-sm"
              disabled={actionLoading}
              onClick={() => onAccept(emergency._id)}
            >
              Accept as Volunteer
            </button>
          )}
          
          {isMineVolunteer && emergency.status !== "completed" && (
  <>
    {/* Volunteer has accepted and is starting toward patient */}
    {["volunteer_accepted", "hospital_notified"].includes(
      emergency.status
    ) && (
      <button
        className="btn btn-outline btn-sm"
        disabled={actionLoading}
        onClick={() =>
          onUpdateStatus(emergency._id, "help_on_way")
        }
      >
        🚑 Mark "Help on the Way"
      </button>
    )}

    {/* Volunteer has reached the patient */}
    {emergency.status === "help_on_way" && (
      <button
        className="btn btn-primary btn-sm"
        disabled={actionLoading}
        onClick={() =>
          onUpdateStatus(emergency._id, "patient_picked_up")
        }
      >
        👤 Patient Picked Up
      </button>
    )}

    {/* Patient is now being transported to hospital */}
    {emergency.status === "patient_picked_up" && (
      <button
        className="btn btn-outline btn-sm"
        disabled={actionLoading}
        onClick={() =>
          onUpdateStatus(emergency._id, "completed")
        }
      >
        ✅ Mark Completed
      </button>
    )}
  </>
)}
        </div>
      )}
    </div>
  );
};

export default EmergencyCard;
