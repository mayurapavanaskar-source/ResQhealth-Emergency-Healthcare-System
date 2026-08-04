// src/pages/PatientDashboard.jsx
// Core patient flow: get live location -> pick emergency type -> submit request ->
// watch real-time status updates (Searching -> Volunteer Accepted -> Hospital
// Notified -> Help on the Way) via Socket.IO, with live map of the responder.

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../api/axios";
import MapView from "../components/MapView";
import StatusTracker from "../components/StatusTracker";
import "../styles/dashboard.css";

const EMERGENCY_TYPES = [
  { key: "accident", label: "🚗 Accident" },
  { key: "heart_attack", label: "❤️ Heart Attack" },
  { key: "burn", label: "🔥 Burn Injury" },
  { key: "pregnancy", label: "🤰 Pregnancy" },
  { key: "breathing", label: "🫁 Breathing Difficulty" },
  { key: "other", label: "⚠️ Other" },
];

const PatientDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [activeEmergency, setActiveEmergency] = useState(null);
  const [history, setHistory] = useState([]);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [selectedType, setSelectedType] = useState("");
  const [description, setDescription] = useState("");
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Fetch the patient's own emergency requests
  const fetchMine = useCallback(async () => {
    try {
      const res = await api.get("/emergency");
      const list = res.data.emergencies;
      setHistory(list);
      const active = list.find((e) => !["completed", "cancelled"].includes(e.status));
      setActiveEmergency(active || null);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchMine();
  }, [fetchMine]);

  // Listen for real-time status updates on this patient's active request
  useEffect(() => {
    if (!socket) return;
    const handleUpdate = (updated) => {
      setActiveEmergency((prev) => (prev && prev._id === updated._id ? updated : prev));
      setHistory((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
      if (!activeEmergency) fetchMine();
    };
    socket.on("emergency:statusUpdate", handleUpdate);
    return () => socket.off("emergency:statusUpdate", handleUpdate);
  }, [socket, activeEmergency, fetchMine]);

  const openTypeModal = () => {
    setError("");
    setShowTypeModal(true);
  };

  const submitEmergency = async () => {
    if (!selectedType) {
      setError("Please select an emergency type.");
      return;
    }
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setLocating(false);
        setSubmitting(true);
        try {
          const { latitude: lat, longitude: lng } = position.coords;
          console.log("Patient latitude:", lat);
console.log("Patient longitude:", lng);
console.log("Location accuracy:", position.coords.accuracy, "meters");
          const res = await api.post("/emergency", {
            type: selectedType,
            description,
            lat,
            lng,
          });
          setActiveEmergency(res.data.emergency);
          setHistory((prev) => [res.data.emergency, ...prev]);
          setShowTypeModal(false);
          setSelectedType("");
          setDescription("");
        } catch (err) {
          setError(err.response?.data?.message || "Failed to create emergency request");
        } finally {
          setSubmitting(false);
        }
      },
      () => {
        setLocating(false);
        setError("Location permission denied. Please allow location access to request help.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const cancelEmergency = async () => {
    if (!activeEmergency) return;
    if (!window.confirm("Cancel this emergency request?")) return;
    try {
      const res = await api.put(`/emergency/${activeEmergency._id}/status`, { status: "cancelled" });
      setActiveEmergency(null);
      setHistory((prev) => prev.map((e) => (e._id === res.data.emergency._id ? res.data.emergency : e)));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel");
    }
  };

  // Build map markers: patient location + accepted responder location (if any)
  const mapMarkers = [];
  let mapCenter = null;
  if (activeEmergency) {
    const [lng, lat] = activeEmergency.location.coordinates;
    mapCenter = [lat, lng];
    mapMarkers.push({ lat, lng, label: "You", type: "patient" });

    const responder = activeEmergency.acceptedByVolunteer || activeEmergency.acceptedByHospital;
    if (responder?.location?.coordinates?.length === 2) {
      const [rlng, rlat] = responder.location.coordinates;
      mapMarkers.push({
        lat: rlat,
        lng: rlng,
        label: responder.name,
        type: activeEmergency.acceptedByVolunteer ? "volunteer" : "hospital",
      });
    }
  }

  return (
    <div className="container dashboard">
      <h1>Hi {user?.name?.split(" ")[0] || "there"} 👋</h1>
      <p className="text-muted">Your safety, one tap away.</p>

      {!activeEmergency ? (
        <div className="sos-panel card">
          <button className="sos-button" onClick={openTypeModal}>
            <span className="sos-ring" />
            <span className="sos-text">
              REQUEST
              <br />
              EMERGENCY
            </span>
          </button>
          <p className="text-muted" style={{ marginTop: 20 }}>
            Tap to share your live location and request immediate help.
          </p>
        </div>
      ) : (
        <div className="active-panel card">
          <div className="active-panel-header">
            <h2>Active Emergency</h2>
            {activeEmergency.status !== "help_on_way" && activeEmergency.status !== "completed" && (
              <button className="btn btn-outline btn-sm" onClick={cancelEmergency}>
                Cancel Request
              </button>
            )}
          </div>

          <StatusTracker status={activeEmergency.status} />

          <div className="active-panel-grid">
            <div>
              <p>
                <strong>Type:</strong>{" "}
                {EMERGENCY_TYPES.find((t) => t.key === activeEmergency.type)?.label || activeEmergency.type}
              </p>
              {activeEmergency.description && (
                <p>
                  <strong>Notes:</strong> {activeEmergency.description}
                </p>
              )}
              {activeEmergency.acceptedByVolunteer && (
                <p>
                  <strong>Volunteer:</strong> {activeEmergency.acceptedByVolunteer.name} ·{" "}
                  {activeEmergency.acceptedByVolunteer.phone}
                </p>
              )}
              {activeEmergency.acceptedByHospital && (
                <p>
                  <strong>Hospital:</strong> {activeEmergency.acceptedByHospital.name} ·{" "}
                  {activeEmergency.acceptedByHospital.phone}
                </p>
              )}
            </div>
          </div>

          <MapView center={mapCenter} markers={mapMarkers} height="320px" />
        </div>
      )}

      {history.length > 0 && (
        <div className="history-section">
          <h2>Request History</h2>
          <div className="history-list">
            {history.map((e) => (
              <div className="card history-item" key={e._id}>
                <div>
                  <strong>{EMERGENCY_TYPES.find((t) => t.key === e.type)?.label || e.type}</strong>
                  <p className="text-muted">{new Date(e.createdAt).toLocaleString()}</p>
                </div>
                <span
                  className={`badge ${
                    e.status === "completed"
                      ? "badge-done"
                      : e.status === "cancelled"
                      ? "badge-cancelled"
                      : "badge-progress"
                  }`}
                >
                  {e.status.replace(/_/g, " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showTypeModal && (
        <div className="modal-overlay" onClick={() => !submitting && !locating && setShowTypeModal(false)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()}>
            <h2>What's the emergency?</h2>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="type-grid">
              {EMERGENCY_TYPES.map((t) => (
                <div
                  key={t.key}
                  className={`type-option ${selectedType === t.key ? "active" : ""}`}
                  onClick={() => setSelectedType(t.key)}
                >
                  {t.label}
                </div>
              ))}
            </div>

            <div className="form-group">
              <label htmlFor="description">Additional details (optional)</label>
              <textarea
                id="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Anything responders should know..."
              />
            </div>

            <button
              className="btn btn-accent btn-block"
              onClick={submitEmergency}
              disabled={locating || submitting}
            >
              {locating ? "Getting your location..." : submitting ? "Sending request..." : "Confirm & Send SOS"}
            </button>
            <button
              className="btn btn-outline btn-block"
              style={{ marginTop: 8 }}
              onClick={() => setShowTypeModal(false)}
              disabled={locating || submitting}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDashboard;
